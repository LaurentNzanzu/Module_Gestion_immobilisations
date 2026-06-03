# backend/app/services/ia_decision_service.py
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import logging
from typing import Optional, Dict, Any, List
from sqlalchemy import func 
from ..models.bien import Bien
from ..models.amortissement import Amortissement
from ..models.maintenance import Maintenance, StatutMaintenance
from ..models.panne import Panne
from ..models.decision_ia import DecisionIA, TypeDecisionEnum
from ..schemas.decision_ia import HealthScoreResponse

logger = logging.getLogger(__name__)

class IADecisionService:
    def __init__(self, db: Session):
        self.db = db

    def _get_latest_amortissement(self, id_bien: int) -> Optional[Amortissement]:
        return self.db.query(Amortissement)\
            .filter(Amortissement.id_bien == id_bien)\
            .order_by(Amortissement.exercice.desc())\
            .first()

    def _get_total_maintenance_cost(self, id_bien: int, start_date: datetime) -> float:
        total_cost = self.db.query(Maintenance)\
            .filter(
                Maintenance.id_bien == id_bien,
                Maintenance.date_fin_reelle.isnot(None),
                Maintenance.date_fin_reelle >= start_date
            )\
            .with_entities(Maintenance.cout)\
            .all()
        return sum(row[0] for row in total_cost if row[0]) or 0.0

    def _count_pannes(self, id_bien: int, start_date: datetime) -> int:
        return self.db.query(Panne)\
            .filter(
                Panne.id_bien == id_bien,
                Panne.date_declaration >= start_date
            )\
            .count()

    def _get_age_info(self, bien: Bien, amortissement: Optional[Amortissement]) -> tuple:
        today = datetime.utcnow()
        date_acquisition = bien.date_acquisition
        
        if date_acquisition:
            if hasattr(date_acquisition, 'timetuple'):
                date_acquisition = datetime(date_acquisition.year, date_acquisition.month, date_acquisition.day)
            age_actuel = (today - date_acquisition).days / 365.25
        else:
            age_actuel = 0.0

        duree_vie_totale = float(amortissement.duree_vie_comptable_ans) if amortissement and amortissement.duree_vie_comptable_ans else 10.0
        if duree_vie_totale <= 0:
            duree_vie_totale = 10.0

        age_restant = max(0.0, duree_vie_totale - age_actuel)
        return age_actuel, age_restant, duree_vie_totale

    def _get_bien_designation(self, bien: Bien) -> str:
        marque = getattr(bien, 'marque', None) or ''
        modele = getattr(bien, 'modele', None) or ''
        designation = f"{marque} {modele}".strip()
        return designation if designation else f"Bien #{bien.id_bien}"

    def calculer_health_score(self, id_bien: int, current_user_id: Optional[int] = None) -> Dict[str, Any]:
        logger.info(f"Début du calcul du Health Score pour le bien ID: {id_bien}")

        bien = self.db.query(Bien).filter(Bien.id_bien == id_bien).first()
        if not bien:
            raise ValueError(f"Bien avec ID {id_bien} non trouvé.")

        amortissement = self._get_latest_amortissement(id_bien)
        valeur_origine = float(amortissement.valeur_origine) if amortissement else float(bien.prix_acquisition or 1.0)
        vnc = float(amortissement.valeur_nette_comptable) if amortissement else float(bien.prix_acquisition or valeur_origine)

        date_limite = datetime.utcnow() - timedelta(days=365)
        cout_maintenance_12m = self._get_total_maintenance_cost(id_bien, date_limite)
        frequence_pannes_12m = self._count_pannes(id_bien, date_limite)
        age_actuel_ans, age_restant_ans, duree_vie_totale = self._get_age_info(bien, amortissement)

        if valeur_origine <= 0:
            logger.warning(f"Valeur origine <= 0 pour bien {id_bien}, utilisation de 1.")
            valeur_origine = 1.0

        ratio_vnc = min(1.0, max(0.0, vnc / valeur_origine))
        composante_financiere = ratio_vnc * 0.30

        ratio_maintenance = min(1.0, cout_maintenance_12m / valeur_origine)
        composante_maintenance = (1 - ratio_maintenance) * 0.30

        ratio_pannes = min(1.0, frequence_pannes_12m / 10.0)
        composante_fiabilite = (1 - ratio_pannes) * 0.20

        ratio_age_restant = min(1.0, max(0.0, age_restant_ans / duree_vie_totale))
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

        bien_designation = self._get_bien_designation(bien)

        response_data = {
            "bien_id": id_bien,
            "bien_designation": bien_designation,
            "score": score_final,
            "statut": statut,
            "valeur_origine": round(valeur_origine, 2),
            "vnc": round(vnc, 2),
            "cout_maintenance_12m": round(cout_maintenance_12m, 2),
            "frequence_pannes_12m": frequence_pannes_12m,
            "age_actuel_ans": round(age_actuel_ans, 2),
            "duree_vie_totale": round(duree_vie_totale, 2),
            "recommandation": recommandation,
            "date_analyse": datetime.utcnow().isoformat()
        }

        if current_user_id:
            try:
                decision_record = DecisionIA(
                    id_bien=id_bien,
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
                logger.info(f"Decision IA enregistrée pour bien ID: {id_bien}")
            except Exception as e:
                logger.error(f"Erreur lors de l'enregistrement de la décision IA pour bien {id_bien}: {e}")
                self.db.rollback()

        logger.info(f"Fin du calcul du Health Score pour le bien ID: {id_bien}, score: {score_final}")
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