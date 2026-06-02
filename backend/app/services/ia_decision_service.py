# backend/app/services/ia_decision_service.py
from sqlalchemy.orm import Session
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta
import json
import logging
from decimal import Decimal, ROUND_HALF_UP

from ..models.decision_ia import DecisionIA, TypeDecisionEnum
from ..models.bien import Bien
from ..models.amortissement import Amortissement
from ..models.maintenance import Maintenance
from ..models.panne import Panne
from ..models.piece_rechange import PieceRechange
from ..schemas.decision_ia import (
    DecisionIACreate, DecisionIAResponse, HealthScoreData,
    PredictionPanneData, AchatRecommandeData, DecisionStrategiqueData, ScanPieceData
)

logger = logging.getLogger(__name__)

class IADecisionService:
    def __init__(self, db: Session):
        self.db = db

    def _to_decimal(self, value: float, precision: int = 2) -> Decimal:
        return Decimal(str(value)).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)

    def calculer_health_score(self, id_bien: int) -> Dict[str, Any]:
        """Calcule le score de santé pour un bien."""
        bien = self.db.query(Bien).filter(Bien.id_bien == id_bien).first()
        if not bien:
            raise ValueError(f"Bien {id_bien} non trouvé")

        # Récupérer les données nécessaires
        amortissement = self.db.query(Amortissement).filter(Amortissement.id_bien == id_bien).order_by(Amortissement.exercice.desc()).first()
        pannes_recentes = self.db.query(Panne).filter(
            Panne.id_bien == id_bien,
            Panne.date_declaration >= datetime.utcnow() - timedelta(days=365)
        ).all()
        maintenances_recentes = self.db.query(Maintenance).filter(
            Maintenance.id_bien == id_bien,
            Maintenance.date_fin_reelle >= datetime.utcnow() - timedelta(days=365)
        ).all()

        # Calculs intermédiaires
        valeur_origine = float(bien.prix_acquisition or 0)
        vnc = float(amortissement.valeur_nette_comptable if amortissement else valeur_origine)
        cout_maintenance_12m = sum(float(m.cout_total or 0) for m in maintenances_recentes)
        frequence_pannes_12m = len(pannes_recentes)
        age_annees = (datetime.utcnow() - bien.date_acquisition).days / 365.25 if bien.date_acquisition else 0
        duree_vie_totale = float(amortissement.duree_vie_comptable_ans if amortissement else 10)
        age_restant = max(0, duree_vie_totale - age_annees)

        # Formule du Health Score
        composante_financiere = (vnc / valeur_origine) * 30 if valeur_origine > 0 else 0
        composante_maintenance = (1 - min(cout_maintenance_12m / valeur_origine, 1)) * 30 if valeur_origine > 0 else 30
        composante_fiabilite = (1 - min(frequence_pannes_12m / 10, 1)) * 20 # Fréquence max de 10 pannes
        composante_duree_vie = (age_restant / duree_vie_totale) * 20 if duree_vie_totale > 0 else 20

        score = composante_financiere + composante_maintenance + composante_fiabilite + composante_duree_vie
        score = min(max(score, 0), 100) # Limiter à 0-100

        # Statut
        if score >= 90: statut = "EXCELLENT"
        elif score >= 70: statut = "SURVEILLE"
        elif score >= 50: statut = "CRITIQUE"
        else: statut = "URGENT"

        # Recommandation
        if statut == "URGENT": recommandation = "Remplacement à prévoir immédiatement"
        elif statut == "CRITIQUE": recommandation = "Intervention nécessaire dans les 6 mois"
        elif statut == "SURVEILLE": recommandation = "Maintenance préventive recommandée"
        else: recommandation = "Aucune action requise"

        data = HealthScoreData(
            score=round(score, 2),
            statut=statut,
            vnc=round(vnc, 2),
            cout_maintenance_12m=round(cout_maintenance_12m, 2),
            frequence_pannes_12m=frequence_pannes_12m,
            recommandation=recommandation
        )

        # Enregistrer la décision
        decision = DecisionIA(
            id_bien=id_bien,
            type_decision=TypeDecisionEnum.HEALTH_SCORE,
            score=score,
            statut=statut,
            contenu=data.model_dump(),
            source_modele="health_score_rule_based_v1"
        )
        self.db.add(decision)
        self.db.commit()

        return data.model_dump()

    def get_recommandations_parc(self) -> List[Dict[str, Any]]:
        """Récupère les scores de santé de tous les biens actifs."""
        biens = self.db.query(Bien).filter(Bien.etat != "REFORME").all()
        result = []
        for b in biens:
            try:
                score_data = self.calculer_health_score(b.id_bien)
                result.append({
                    "bien_id": b.id_bien,
                    "bien_designation": f"{b.marque or b.fabricant} {b.modele or ''}".strip(),
                    **score_data
                })
            except Exception as e:
                logger.error(f"Erreur calcul health score pour bien {b.id_bien}: {e}")
                continue
        return result

    def generer_prediction_panne(self, id_bien: int) -> Dict[str, Any]:
        """Génère une prédiction de panne (simulation)."""
        # Simulation : pour l'instant, on génère des données factices basées sur l'historique
        pannes = self.db.query(Panne).filter(Panne.id_bien == id_bien).order_by(Panne.date_declaration.asc()).all()
        frequence = len(pannes) / 2.0 # Moyenne sur 2 ans
        probabilite_30j = min(frequence * (30/365), 1.0)
        probabilite_90j = min(frequence * (90/365), 1.0)
        date_panne = datetime.utcnow() + timedelta(days=60) # Simulation

        data = PredictionPanneData(
            probabilite_panne_30j=round(probabilite_30j, 2),
            probabilite_panne_90j=round(probabilite_90j, 2),
            date_prevision_panne=date_panne.isoformat(),
            type_panne_predite="MECANIQUE", # Simulation
            intervention_recommandee="Contrôle du système hydraulique", # Simulation
            cout_estime=500000 # Simulation
        )

        decision = DecisionIA(
            id_bien=id_bien,
            type_decision=TypeDecisionEnum.PREDICTION_PANNE,
            contenu=data.model_dump(),
            source_modele="prediction_panne_mock_v1"
        )
        self.db.add(decision)
        self.db.commit()

        return data.model_dump()

    def generer_alertes_achat_pieces(self) -> List[Dict[str, Any]]:
        """Génère des alertes d'achat basées sur le stock et la consommation."""
        # Simulation : on prend les pièces en dessous du stock minimum
        pieces = self.db.query(PieceRechange).filter(
            PieceRechange.stock_actuel < PieceRechange.stock_minimum
        ).all()
        result = []
        for p in pieces:
            consommation_mensuelle = 5 # Simulation
            stock_estime_60j = p.stock_actuel - (consommation_mensuelle * 2)
            action = "ACHAT_URGENT" if stock_estime_60j < 0 else "SURVEILLER"
            qte_reco = max(0, p.stock_minimum - p.stock_actuel + consommation_mensuelle)

            data = AchatRecommandeData(
                stock_actuel=p.stock_actuel,
                stock_estime_60j=stock_estime_60j,
                action=action,
                quantite_recommandee=qte_reco,
                meilleur_prix=4000, # Simulation
                fournisseur="Fournisseur X", # Simulation
                economie_estimee=0 # Simulation
            )

            decision = DecisionIA(
                id_piece=p.id_piece,
                type_decision=TypeDecisionEnum.ACHAT_RECOMMENDE,
                contenu=data.model_dump(),
                source_modele="alerte_achat_rule_based_v1"
            )
            self.db.add(decision)
            result.append({
                "piece_id": p.id_piece,
                "reference": p.reference,
                "designation": p.designation,
                **data.model_dump()
            })

        self.db.commit()
        return result

    def generer_decision_strategique(self, id_bien: int) -> Dict[str, Any]:
        """Génère une décision de remplacement/conserve basée sur les coûts."""
        bien = self.db.query(Bien).filter(Bien.id_bien == id_bien).first()
        if not bien:
            raise ValueError(f"Bien {id_bien} non trouvé")

        # Simuler des coûts
        cout_conserver = 7400000 # Simulation
        cout_remplacer = 3800000 # Simulation
        economie = cout_conserver - cout_remplacer

        data = DecisionStrategiqueData(
            decision="REMPLACEMENT_RECOMMANDE",
            delai="6_mois",
            cout_conserver_annuel=cout_conserver,
            cout_remplacer_annuel=cout_remplacer,
            economie_annuelle=economie,
            raisons=[
                "Ratio coût_entretien / valeur = 23% (seuil max 15%)",
                "Fréquence pannes: 4x (moyenne flotte: 1.5x)",
                "VNC actuelle: 4.500.000 FCFA (reprise possible)"
            ],
            actions_suggerees=[
                "Programmer cession via module Mouvements",
                "Commencer recherche remplaçant (Toyota Hilux 2026)",
                "Budget prévisionnel: 18.000.000 FCFA"
            ]
        )

        decision = DecisionIA(
            id_bien=id_bien,
            type_decision=TypeDecisionEnum.DECISION_STRATEGIQUE,
            contenu=data.model_dump(),
            source_modele="decision_strategique_rule_based_v1"
        )
        self.db.add(decision)
        self.db.commit()

        return data.model_dump()