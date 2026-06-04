# backend/app/services/ia_decision_service.py
import logging
from sqlalchemy.orm import Session
from typing import Dict, List, Any, Optional
from datetime import datetime, timedelta
from decimal import Decimal, ROUND_HALF_UP
import sqlalchemy as sa

from ..models.decision_ia import DecisionIA, TypeDecisionEnum
from ..models.bien import Bien
from ..models.amortissement import Amortissement
from ..models.maintenance import Maintenance
from ..models.panne import Panne
from ..models.piece_rechange import PieceRechange
from ..models.ligne_besoin import LigneBesoin
from ..models.besoin import Besoin, StatutBesoin
from ..core.config import settings

logger = logging.getLogger(__name__)

PRIX_NEUF_FACTOR = getattr(settings, 'PRIX_NEUF_FACTOR', 1.20)
MAINTENANCE_ESTIMEE_PCT = getattr(settings, 'MAINTENANCE_ESTIMEE_PCT', 0.10)
SEUIL_REMPLACEMENT = getattr(settings, 'SEUIL_REMPLACEMENT', 0.85)

class IADecisionService:
    def __init__(self, db: Session):
        self.db = db

    def _round(self, value: float) -> float:
        return float(Decimal(str(value)).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP))

    def _get_designation_bien(self, bien: Bien) -> str:
        marque = getattr(bien, 'marque', None) or getattr(bien, 'fabricant', None) or ''
        modele = getattr(bien, 'modele', None) or ''
        designation = f"{marque} {modele}".strip()
        if not designation:
            designation = f"Bien #{bien.id_bien}"
        return designation

    def calculer_health_score(self, bien_id: int, current_user_id: Optional[int] = None) -> Dict[str, Any]:
        """
        Calcule le Health Score pour un bien spécifique.
        """
        bien = self.db.query(Bien).filter(Bien.id_bien == bien_id).first()
        if not bien:
            raise ValueError("Bien non trouvé")

        amort = self.db.query(Amortissement).filter(
            Amortissement.id_bien == bien_id
        ).order_by(Amortissement.exercice.desc()).first()

        valeur_origine = float(bien.prix_acquisition) if bien.prix_acquisition else 0.0
        duree_vie = float(amort.duree_vie_comptable_ans) if amort and amort.duree_vie_comptable_ans else 5.0
        
        if duree_vie <= 0:
            duree_vie = 5.0
        if valeur_origine <= 0:
            valeur_origine = 1.0

        one_year_ago = datetime.utcnow() - timedelta(days=365)
        maints = self.db.query(Maintenance).filter(
            Maintenance.id_bien == bien_id,
            Maintenance.date_fin_reelle >= one_year_ago
        ).all()
        cout_maintenance_12m = sum(float(m.cout) for m in maints if m.cout)

        pannes = self.db.query(Panne).filter(
            Panne.id_bien == bien_id,
            Panne.date_declaration >= one_year_ago
        ).count()

        date_acq = bien.date_acquisition or datetime.utcnow().date()
        age_actuel = (datetime.utcnow().date() - date_acq).days / 365.25

        vnc_actuelle = valeur_origine - (valeur_origine / duree_vie * age_actuel)
        if vnc_actuelle < 0:
            vnc_actuelle = 0.0

        amort_annuel_base = valeur_origine / duree_vie if duree_vie > 0 else 0

        ratio_vnc = min(1.0, max(0.0, vnc_actuelle / valeur_origine))
        composante_financiere = ratio_vnc * 0.30

        ratio_maintenance = min(1.0, cout_maintenance_12m / valeur_origine)
        composante_maintenance = (1 - ratio_maintenance) * 0.30

        ratio_pannes = min(1.0, pannes / 10.0)
        composante_fiabilite = (1 - ratio_pannes) * 0.20

        ratio_age_restant = min(1.0, max(0.0, (duree_vie - age_actuel) / duree_vie))
        composante_duree_vie = ratio_age_restant * 0.20

        score_brut = composante_financiere + composante_maintenance + composante_fiabilite + composante_duree_vie
        score_final = round(score_brut * 100, 2)

        if score_final >= 90:
            statut = "EXCELLENT"
            recommandation = "Aucune action requise"
        elif score_final >= 70:
            statut = "SURVEILLE"
            recommandation = "Maintenance préventive recommandée"
        elif score_final >= 50:
            statut = "CRITIQUE"
            recommandation = "Intervention nécessaire dans les 6 mois"
        else:
            statut = "URGENT"
            recommandation = "Remplacement à prévoir immédiatement"

        bien_designation = self._get_designation_bien(bien)

        response_data = {
            "bien_id": bien_id,
            "bien_designation": bien_designation,
            "score": score_final,
            "statut": statut,
            "valeur_origine": round(valeur_origine, 2),
            "vnc": round(vnc_actuelle, 2),
            "cout_maintenance_12m": round(cout_maintenance_12m, 2),
            "frequence_pannes_12m": pannes,
            "age_actuel_ans": round(age_actuel, 2),
            "duree_vie_totale": round(duree_vie, 2),
            "recommandation": recommandation,
            "date_analyse": datetime.utcnow().isoformat()
        }

        if current_user_id:
            try:
                decision_record = DecisionIA(
                    id_bien=bien_id,
                    id_utilisateur=current_user_id,
                    type_decision=TypeDecisionEnum.HEALTH_SCORE,
                    score=score_final,
                    statut=statut,
                    contenu=str(response_data),
                    source_modele="health_score_rule_based_v1",
                    date_creation=datetime.utcnow()
                )
                self.db.add(decision_record)
                self.db.commit()
                logger.info(f"Decision IA enregistrée pour bien ID: {bien_id}")
            except Exception as e:
                logger.error(f"Erreur lors de l'enregistrement de la décision IA pour bien {bien_id}: {e}")
                self.db.rollback()

        return response_data

    def generer_recommandations_parc(self, user_id: Optional[int] = None) -> List[Dict[str, Any]]:
        tous_les_biens = self.db.query(Bien).all()
        resultats = []
        
        for bien in tous_les_biens:
            try:
                health_data = self.calculer_health_score(bien.id_bien, user_id)
                resultats.append(health_data)
            except Exception as e:
                logger.warning(f"Erreur calcul health score pour bien {bien.id_bien}: {e}")
                continue
        
        resultats.sort(key=lambda x: x.get('score', 100))
        
        return resultats

    def _get_moyenne_pannes_flotte(self, type_bien: str) -> float:
        one_year_ago = datetime.utcnow() - timedelta(days=365)
        
        subquery = self.db.query(
            Panne.id_bien, 
            sa.func.count(Panne.id_panne).label('nb_pannes')
        ).filter(
            Panne.date_declaration >= one_year_ago
        ).group_by(Panne.id_bien).subquery()

        avg_result = self.db.query(
            sa.func.avg(subquery.c.nb_pannes)
        ).join(Bien, Bien.id_bien == subquery.c.id_bien).filter(
            Bien.type_bien == type_bien
        ).scalar()

        return float(avg_result) if avg_result else 0.0

    def generer_decision_strategique(self, bien_id: int, id_utilisateur: int) -> Dict[str, Any]:
        bien = self.db.query(Bien).filter(Bien.id_bien == bien_id).first()
        if not bien:
            raise ValueError("Bien non trouvé")

        metrics = self.calculer_health_score(bien_id, id_utilisateur)
        
        valeur_origine = metrics["valeur_origine"]
        duree_vie = metrics["duree_vie_totale"]
        cout_maint_12m = metrics["cout_maintenance_12m"]
        freq_pannes = metrics["frequence_pannes_12m"]
        age_actuel = metrics["age_actuel_ans"]
        vnc_actuelle = metrics["vnc"]
        amort_annuel_base = valeur_origine / duree_vie if duree_vie > 0 else 0

        cout_conserver_annuel = self._round(amort_annuel_base + cout_maint_12m)

        prix_neuf_estime = valeur_origine * PRIX_NEUF_FACTOR
        amortissement_estime = prix_neuf_estime / duree_vie if duree_vie > 0 else 0
        maintenance_estimee = prix_neuf_estime * MAINTENANCE_ESTIMEE_PCT
        cout_remplacer_annuel = self._round(amortissement_estime + maintenance_estimee)

        economie_annuelle = self._round(cout_conserver_annuel - cout_remplacer_annuel)

        seuil_decision = cout_conserver_annuel * SEUIL_REMPLACEMENT
        
        if cout_remplacer_annuel < seuil_decision:
            decision = "REMPLACEMENT_RECOMMANDE"
            delai = "6_mois"
        else:
            decision = "CONSERVATION"
            delai = "N/A"

        raisons = []
        
        if valeur_origine > 0:
            ratio_entretien = cout_maint_12m / valeur_origine
            if ratio_entretien > 0.15:
                raisons.append(f"Ratio coût entretien / valeur = {int(ratio_entretien*100)}% (seuil max recommandé 15%)")

        if bien.type_bien:
            moyenne_flotte = self._get_moyenne_pannes_flotte(bien.type_bien)
            if moyenne_flotte > 0 and freq_pannes > moyenne_flotte:
                raisons.append(f"Fréquence pannes: {freq_pannes}x (moyenne flotte: {self._round(moyenne_flotte)}x)")

        if valeur_origine > 0 and (vnc_actuelle / valeur_origine) < 0.20:
            raisons.append(f"VNC actuelle: {int(vnc_actuelle)} FCFA (moins de 20% de la valeur d'origine)")

        if age_actuel > (duree_vie * 0.7):
            raisons.append(f"Âge avancé: {int(age_actuel)} ans (durée de vie: {int(duree_vie)} ans)")

        if economie_annuelle > 0:
            raisons.append(f"Le coût de remplacement est inférieur au coût de conservation ({int(economie_annuelle)} FCFA/an)")

        if not raisons:
            raisons.append("Analyse basée sur les données disponibles : stabilité opérationnelle")

        actions_suggerees = []
        if decision == "REMPLACEMENT_RECOMMANDE":
            budget_previs = self._round(prix_neuf_estime)
            actions_suggerees = [
                "Programmer la cession via le module Mouvements",
                f"Commencer la recherche d'un bien neuf (budget prévisionnel: {int(budget_previs)} FCFA)",
                "Prévoir le remplacement dans les 6 mois"
            ]
        else:
            actions_suggerees = [
                "Planifier une maintenance préventive approfondie",
                "Surveiller l'évolution des coûts de maintenance",
                "Revoir l'analyse dans 6 mois"
            ]

        contenu_json = {
            "bien_id": bien_id,
            "decision": decision,
            "delai": delai,
            "cout_conserver_annuel": cout_conserver_annuel,
            "cout_remplacer_annuel": cout_remplacer_annuel,
            "economie_annuelle": economie_annuelle,
            "raisons": raisons,
            "actions_suggerees": actions_suggerees
        }

        try:
            decision_ia = DecisionIA(
                id_bien=bien_id,
                id_utilisateur=id_utilisateur,
                type_decision=TypeDecisionEnum.DECISION_STRATEGIQUE,
                score=None,
                statut=decision,
                contenu=str(contenu_json),
                source_modele="decision_strategique_rule_based_v1"
            )
            self.db.add(decision_ia)
            self.db.commit()
        except Exception as e:
            logger.error(f"Erreur enregistrement décision stratégique: {e}")
            self.db.rollback()

        return {
            "bien_id": bien_id,
            "bien_designation": self._get_designation_bien(bien),
            "decision": decision,
            "delai": delai,
            "cout_conserver_annuel": cout_conserver_annuel,
            "cout_remplacer_annuel": cout_remplacer_annuel,
            "economie_annuelle": economie_annuelle,
            "raisons": raisons,
            "actions_suggerees": actions_suggerees,
            "date_analyse": datetime.utcnow()
        }

    def generer_alertes_achat_pieces(self, id_utilisateur: Optional[int] = None) -> List[Dict[str, Any]]:
        pieces = self.db.query(PieceRechange).filter(PieceRechange.est_active == True).all()
        
        one_year_ago = datetime.utcnow() - timedelta(days=365)
        
        consommation = self.db.query(
            LigneBesoin.id_piece,
            sa.func.sum(LigneBesoin.quantite).label('total_sorties')
        ).join(
            Besoin, LigneBesoin.id_besoin == Besoin.id_besoin
        ).filter(
            Besoin.statut == StatutBesoin.APPROUVEE,
            Besoin.date_creation >= one_year_ago
        ).group_by(
            LigneBesoin.id_piece
        ).all()
        
        consommation_dict = {row.id_piece: row.total_sorties for row in consommation}

        alertes = []

        for piece in pieces:
            stock_actuel = piece.stock_actuel or 0
            stock_minimum = piece.stock_minimum or 5
            total_sorties = consommation_dict.get(piece.id_piece, 0)
            consommation_mensuelle = total_sorties / 12 if total_sorties > 0 else 0
            
            stock_projete_60j = stock_actuel - (consommation_mensuelle * 2)

            if stock_projete_60j < 0:
                action = "ACHAT_URGENT"
                quantite_recommandee = int(abs(stock_projete_60j) + stock_minimum)
            elif stock_projete_60j < stock_minimum or stock_actuel < stock_minimum:
                action = "SURVEILLER"
                quantite_recommandee = max(0, stock_minimum - stock_actuel)
            else:
                action = "OK"
                quantite_recommandee = 0

            if action != "OK":
                alerte = {
                    "piece_id": piece.id_piece,
                    "reference": piece.reference,
                    "designation": piece.designation,
                    "stock_actuel": stock_actuel,
                    "stock_minimum": stock_minimum,
                    "consommation_mensuelle_moyenne": round(consommation_mensuelle, 2),
                    "stock_estime_60j": round(stock_projete_60j, 2),
                    "action": action,
                    "quantite_recommandee": quantite_recommandee,
                    "date_analyse": datetime.utcnow().isoformat()
                }
                alertes.append(alerte)
                
                if id_utilisateur:
                    try:
                        decision_ia = DecisionIA(
                            id_piece=piece.id_piece,
                            id_utilisateur=id_utilisateur,
                            type_decision=TypeDecisionEnum.ACHAT_RECOMMANDE,
                            score=None,
                            statut=action,
                            contenu=str(alerte),
                            source_modele="alerte_achat_rule_based_v1"
                        )
                        self.db.add(decision_ia)
                        self.db.commit()
                    except Exception as e:
                        logger.error(f"Erreur enregistrement alerte pour pièce {piece.id_piece}: {e}")
                        self.db.rollback()

        alertes.sort(key=lambda x: 0 if x["action"] == "ACHAT_URGENT" else 1)
        
        return alertes