import logging
from sqlalchemy.orm import Session
from typing import Dict, List, Any, Optional
from datetime import datetime, timedelta
from decimal import Decimal, ROUND_HALF_UP
import sqlalchemy as sa # Nécessaire pour func.sum

from ..models.decision_ia import DecisionIA, TypeDecisionEnum
from ..models.bien import Bien
from ..models.amortissement import Amortissement
from ..models.maintenance import Maintenance
from ..models.panne import Panne
from ..models.piece_rechange import PieceRechange
from ..models.ligne_besoin import LigneBesoin
from ..models.besoin import Besoin, StatutBesoin # Importer StatutBesoin
from ..core.config import settings

logger = logging.getLogger(__name__)

# Coefficients configurables via .env avec valeurs par défaut
PRIX_NEUF_FACTOR = getattr(settings, 'PRIX_NEUF_FACTOR', 1.20) # +20% inflation/majoration
MAINTENANCE_ESTIMEE_PCT = getattr(settings, 'MAINTENANCE_ESTIMEE_PCT', 0.10) # 10% du prix neuf
SEUIL_REMPLACEMENT = getattr(settings, 'SEUIL_REMPLACEMENT', 0.85) # Économie > 15% pour recommander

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

    def calculer_health_score(self, bien_id: int) -> Dict[str, Any]:
        """
        Méthode existante (Phase 1.1) - Simplifiée ici pour l'exemple.
        Retourne les métriques nécessaires à la décision stratégique.
        """
        bien = self.db.query(Bien).filter(Bien.id_bien == bien_id).first()
        if not bien:
            raise ValueError("Bien non trouvé")

        # 1. Amortissement le plus récent
        amort = self.db.query(Amortissement).filter(
            Amortissement.id_bien == bien_id
        ).order_by(Amortissement.exercice.desc()).first()

        valeur_origine = float(bien.prix_acquisition) if bien.prix_acquisition else 0.0
        duree_vie = float(amort.duree_vie_comptable_ans) if amort and amort.duree_vie_comptable_ans else 5.0
        
        # Sécurité division par zéro
        if duree_vie <= 0: duree_vie = 5.0
        if valeur_origine <= 0: valeur_origine = 1.0

        # 2. Coût maintenance 12 derniers mois
        one_year_ago = datetime.utcnow() - timedelta(days=365)
        maints = self.db.query(Maintenance).filter(
            Maintenance.id_bien == bien_id,
            Maintenance.date_fin_reelle >= one_year_ago
        ).all()
        cout_maintenance_12m = sum(float(m.cout) for m in maints if m.cout)

        # 3. Fréquence pannes 12 derniers mois
        pannes = self.db.query(Panne).filter(
            Panne.id_bien == bien_id,
            Panne.date_declaration >= one_year_ago
        ).count()

        # 4. Âge actuel
        date_acq = bien.date_acquisition or datetime.utcnow().date()
        age_actuel = (datetime.utcnow().date() - date_acq).days / 365.25

        # Calcul VNC actuelle (approximatif si pas d'amortissement récent)
        vnc_actuelle = valeur_origine - (valeur_origine / duree_vie * age_actuel)
        if vnc_actuelle < 0: vnc_actuelle = 0.0

        return {
            "valeur_origine": valeur_origine,
            "duree_vie_totale": duree_vie,
            "cout_maintenance_12m": cout_maintenance_12m,
            "frequence_pannes_12m": pannes,
            "age_actuel_ans": age_actuel,
            "vnc_actuelle": vnc_actuelle,
            "amortissement_annuel_base": valeur_origine / duree_vie if duree_vie > 0 else 0
        }

    def _get_moyenne_pannes_flotte(self, type_bien: str) -> float:
        """Calcule la moyenne des pannes sur 12 mois pour un type de bien donné."""
        one_year_ago = datetime.utcnow() - timedelta(days=365)
        
        # Sous-requête pour compter les pannes par bien
        subquery = self.db.query(
            Panne.id_bien, 
            sa.func.count(Panne.id_panne).label('nb_pannes')
        ).filter(
            Panne.date_declaration >= one_year_ago
        ).group_by(Panne.id_bien).subquery()

        # Jointure avec les biens du même type
        avg_result = self.db.query(
            sa.func.avg(subquery.c.nb_pannes)
        ).join(Bien, Bien.id_bien == subquery.c.id_bien).filter(
            Bien.type_bien == type_bien
        ).scalar()

        return float(avg_result) if avg_result else 0.0

    def generer_decision_strategique(self, bien_id: int, id_utilisateur: int) -> Dict[str, Any]:
        """
        Génère une analyse stratégique Conserver vs Remplacer.
        """
        # 1. Récupérer le bien
        bien = self.db.query(Bien).filter(Bien.id_bien == bien_id).first()
        if not bien:
            raise ValueError("Bien non trouvé")

        # 2. Récupérer les métriques via Health Score (réutilisation)
        metrics = self.calculer_health_score(bien_id)
        
        valeur_origine = metrics["valeur_origine"]
        duree_vie = metrics["duree_vie_totale"]
        cout_maint_12m = metrics["cout_maintenance_12m"]
        freq_pannes = metrics["frequence_pannes_12m"]
        age_actuel = metrics["age_actuel_ans"]
        vnc_actuelle = metrics["vnc_actuelle"]
        amort_annuel_base = metrics["amortissement_annuel_base"]

        # --- SCÉNARIO A : CONSERVER ---
        # Coût total A = Amortissement annuel + Coût maintenance 12m
        cout_conserver_annuel = self._round(amort_annuel_base + cout_maint_12m)

        # --- SCÉNARIO B : REMPLACER ---
        # Prix neuf estimé = Valeur origine * 1.2 (inflation/majoration)
        prix_neuf_estime = valeur_origine * PRIX_NEUF_FACTOR
        
        # Amortissement estimé = Prix neuf / Durée de vie
        amortissement_estime = prix_neuf_estime / duree_vie if duree_vie > 0 else 0
        
        # Maintenance estimée = 10% du prix neuf (première année)
        maintenance_estimee = prix_neuf_estime * MAINTENANCE_ESTIMEE_PCT
        
        # Coût total B = Amortissement estimé + Maintenance estimée
        cout_remplacer_annuel = self._round(amortissement_estime + maintenance_estimee)

        # --- CALCUL ÉCONOMIE ---
        economie_annuelle = self._round(cout_conserver_annuel - cout_remplacer_annuel)

        # --- DÉCISION ---
        # Si Coût_total_B < Coût_total_A * 0.85 (soit économie > 15%)
        seuil_decision = cout_conserver_annuel * SEUIL_REMPLACEMENT
        
        if cout_remplacer_annuel < seuil_decision:
            decision = "REMPLACEMENT_RECOMMANDE"
            delai = "6_mois"
        else:
            decision = "CONSERVATION"
            delai = "N/A"

        # --- GÉNÉRATION DES RAISONS ---
        raisons = []
        
        # 1. Ratio coût entretien
        if valeur_origine > 0:
            ratio_entretien = cout_maint_12m / valeur_origine
            if ratio_entretien > 0.15:
                raisons.append(f"Ratio coût entretien / valeur = {int(ratio_entretien*100)}% (seuil max recommandé 15%)")

        # 2. Fréquence pannes vs Moyenne flotte
        if bien.type_bien:
            moyenne_flotte = self._get_moyenne_pannes_flotte(bien.type_bien)
            if moyenne_flotte > 0 and freq_pannes > moyenne_flotte:
                raisons.append(f"Fréquence pannes: {freq_pannes}x (moyenne flotte: {self._round(moyenne_flotte)}x)")

        # 3. VNC faible
        if valeur_origine > 0 and (vnc_actuelle / valeur_origine) < 0.20:
            raisons.append(f"VNC actuelle: {int(vnc_actuelle)} FCFA (moins de 20% de la valeur d'origine)")

        # 4. Âge avancé
        if age_actuel > (duree_vie * 0.7):
            raisons.append(f"Âge avancé: {int(age_actuel)} ans (durée de vie: {int(duree_vie)} ans)")

        # 5. Raison économique directe
        if economie_annuelle > 0:
            raisons.append(f"Le coût de remplacement est inférieur au coût de conservation ({int(economie_annuelle)} FCFA/an)")

        if not raisons:
            raisons.append("Analyse basée sur les données disponibles : stabilité opérationnelle")

        # --- ACTIONS SUGGÉRÉES ---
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

        # --- ENREGISTREMENT DANS decisions_ia ---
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

        decision_ia = DecisionIA(
            id_bien=bien_id,
            id_utilisateur=id_utilisateur,
            type_decision=TypeDecisionEnum.DECISION_STRATEGIQUE,
            score=None, # Non applicable pour cette analyse
            statut=decision,
            contenu=str(contenu_json), # Stockage en string JSON comme per schema
            source_modele="decision_strategique_rule_based_v1"
        )
        self.db.add(decision_ia)
        self.db.commit()

        # --- RÉPONSE FINALE ---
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

    # --- PHASE 1.3 : ALERTES ACHAT DE PIÈCES ---
    def generer_alertes_achat_pieces(self, id_utilisateur: Optional[int] = None) -> List[Dict[str, Any]]:
        """
        Phase 1.3 - Génère des alertes d'achat pour les pièces dont le stock est insuffisant.
        
        Parcourt toutes les pièces actives, calcule la consommation des 12 derniers mois
        à partir des besoins APPROUVÉS, projette le stock à 60 jours, et retourne les alertes.
        """
        # 1. Récupérer toutes les pièces actives
        pieces = self.db.query(PieceRechange).filter(PieceRechange.est_active == True).all()
        
        # 2. Calculer la consommation des 12 derniers mois (besoins APPROUVÉS uniquement)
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

        # 3. Traiter chaque pièce
        for piece in pieces:
            stock_actuel = piece.stock_actuel or 0
            stock_minimum = piece.stock_minimum or 5
            total_sorties = consommation_dict.get(piece.id_piece, 0)
            consommation_mensuelle = total_sorties / 12 if total_sorties > 0 else 0
            
            # Calcul du stock projeté à 60 jours
            stock_projete_60j = stock_actuel - (consommation_mensuelle * 2)

            # Détermination de l'action
            if stock_projete_60j < 0:
                action = "ACHAT_URGENT"
                # Quantité = déficit + stock minimum pour sécuriser
                quantite_recommandee = int(abs(stock_projete_60j) + stock_minimum)
            elif stock_projete_60j < stock_minimum or stock_actuel < stock_minimum:
                action = "SURVEILLER"
                # Quantité = combler l'écart avec le stock minimum, si nécessaire
                quantite_recommandee = max(0, stock_minimum - stock_actuel)
            else:
                action = "OK"
                quantite_recommandee = 0

            # Créer l'alerte seulement si action n'est pas OK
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
                
                # Enregistrer dans decisions_ia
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
                        self.db.rollback() # Annuler la transaction en cas d'erreur

        # Trier par urgence (ACHAT_URGENT en premier)
        alertes.sort(key=lambda x: 0 if x["action"] == "ACHAT_URGENT" else 1)
        
        return alertes
    
    def generer_recommandations_parc(self, user_id: Optional[int] = None) -> List[Dict[str, Any]]:
        """
        Génère les recommandations IA pour l'ensemble du parc immobilier.
        Retourne la liste des Health Scores de tous les biens actifs.
        """
        # Récupérer tous les biens actifs (non réformés)
        tous_les_biens = self.db.query(Bien).filter(
            Bien.etat != "REFORME"
        ).all()
        
        resultats = []
        
        for bien in tous_les_biens:
            try:
                # Calculer le Health Score pour chaque bien
                health_data = self.calculer_health_score(bien.id_bien, user_id)
                resultats.append(health_data)
            except Exception as e:
                logger.warning(f"Erreur calcul health score pour bien {bien.id_bien}: {e}")
                continue
        
        # Trier par score croissant (le plus critique en premier)
        resultats.sort(key=lambda x: x.get('score', 100))
        
        return resultats