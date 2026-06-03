# backend/app/services/ia_decision_service.py
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from decimal import Decimal, ROUND_HALF_UP
import logging
from typing import Optional
from ..models.bien import Bien
from ..models.amortissement import Amortissement
from ..models.maintenance import Maintenance
from ..models.panne import Panne
from ..models.decision_ia import DecisionIA, TypeDecisionEnum
from ..schemas.decision_ia import HealthScoreResponse # Assurez-vous que ce schéma existe

logger = logging.getLogger(__name__)

class IADecisionService:
    def __init__(self, db: Session):
        self.db = db

    def _get_latest_amortissement(self, id_bien: int) -> Optional[Amortissement]:
        """Récupère l'amortissement le plus récent pour un bien."""
        return self.db.query(Amortissement)\
            .filter(Amortissement.id_bien == id_bien)\
            .order_by(Amortissement.exercice.desc())\
            .first()

    def _get_total_maintenance_cost(self, id_bien: int, start_date: datetime) -> float:
        """Calcule le coût total des maintenances sur une période."""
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
        """Compte le nombre de pannes sur une période."""
        count = self.db.query(Panne)\
            .filter(
                Panne.id_bien == id_bien,
                Panne.date_declaration >= start_date
            )\
            .count()
        return count

    def _get_age_info(self, bien: Bien, amortissement: Optional[Amortissement]) -> tuple[float, float]:
        """Calcule l'âge actuel et l'âge restant du bien."""
        today = datetime.now()
        date_acquisition = bien.date_acquisition
        if date_acquisition:
            age_actuel = (today - date_acquisition).days / 365.25
        else:
            age_actuel = 0.0 # Valeur par défaut si date non disponible

        duree_vie_totale = amortissement.duree_vie_comptable_ans if amortissement else 5.0 # Valeur par défaut
        if duree_vie_totale <= 0:
             duree_vie_totale = 10.0 # Valeur par défaut supplémentaire

        age_restant = max(0.0, duree_vie_totale - age_actuel)
        return age_actuel, age_restant, duree_vie_totale


    def calculer_health_score(self, id_bien: int, current_user_id: int) -> HealthScoreResponse:
        """
        Calcule le Health Score pour un bien spécifique.
        """
        logger.info(f"Début du calcul du Health Score pour le bien ID: {id_bien}")

        # 1. Vérifier existence du bien
        bien = self.db.query(Bien).filter(Bien.id_bien == id_bien).first()
        if not bien:
            raise ValueError(f"Bien avec ID {id_bien} non trouvé.")

        # 2. Récupérer l'amortissement le plus récent
        amortissement = self._get_latest_amortissement(id_bien)
        valeur_origine = float(amortissement.valeur_origine) if amortissement else float(bien.prix_acquisition or 0)
        vnc = float(amortissement.valeur_nette_comptable) if amortissement else float(bien.prix_acquisition or 0)

        # 3. Calculer les coûts de maintenance sur 12 mois
        date_limite = datetime.now() - timedelta(days=365)
        cout_maintenance_12m = self._get_total_maintenance_cost(id_bien, date_limite)

        # 4. Compter les pannes sur 12 mois
        frequence_pannes_12m = self._count_pannes(id_bien, date_limite)

        # 5. Calculer l'âge
        age_actuel_ans, age_restant_ans, duree_vie_totale = self._get_age_info(bien, amortissement)


        # --- Application des seuils de sécurité ---
        if valeur_origine <= 0:
            logger.warning(f"Valeur origine <= 0 pour bien {id_bien}, utilisation de 1.")
            valeur_origine = 1.0
        if duree_vie_totale <= 0:
             logger.warning(f"Durée de vie totale <= 0 pour bien {id_bien}, utilisation de 10.")
             duree_vie_totale = 10.0

        # --- Calcul des composantes du score ---
        # Composante Financière (30%)
        ratio_vnc = vnc / valeur_origine
        composante_financiere = min(1.0, max(0.0, ratio_vnc)) * 0.30 # Plafonner entre 0 et 1

        # Composante Maintenance (30%)
        ratio_maintenance = cout_maintenance_12m / valeur_origine
        ratio_maintenance_clipped = min(1.0, max(0.0, ratio_maintenance)) # Plafonner entre 0 et 1
        composante_maintenance = (1 - ratio_maintenance_clipped) * 0.30

        # Composante Fiabilité (20%)
        ratio_pannes = frequence_pannes_12m / 10.0
        ratio_pannes_clipped = min(1.0, max(0.0, ratio_pannes)) # Plafonner entre 0 et 1
        composante_fiabilite = (1 - ratio_pannes_clipped) * 0.20

        # Composante Durée de vie (20%)
        ratio_age_restant = age_restant_ans / duree_vie_totale
        composante_duree_vie = min(1.0, max(0.0, ratio_age_restant)) * 0.20 # Plafonner entre 0 et 1

        # --- Calcul du score final ---
        score_brut = (composante_financiere + composante_maintenance + composante_fiabilite + composante_duree_vie)
        score_final = round(score_brut * 100, 2) # Arrondir à 2 décimales

        # --- Détermination du statut et de la recommandation ---
        if 90 <= score_final <= 100:
            statut = "EXCELLENT"
            recommandation = "Aucune action requise"
        elif 70 <= score_final < 90:
            statut = "SURVEILLE"
            recommandation = "Maintenance préventive recommandée"
        elif 50 <= score_final < 70:
            statut = "CRITIQUE"
            recommandation = "Intervention nécessaire dans les 6 mois"
        elif 0 <= score_final < 50:
            statut = "URGENT"
            recommandation = "Remplacement à prévoir immédiatement"
        else: # Cas improbable de score négatif
             score_final = 0.0
             statut = "URGENT"
             recommandation = "Erreur de calcul, remplacer immédiatement"


        # --- Désignation du bien ---
        designation_parts = []
        if bien.marque:
            designation_parts.append(bien.marque)
        elif bien.fabricant: # Supposons que le modèle 'Bien' ait un champ 'fabricant'
            designation_parts.append(bien.fabricant)
        if bien.modele:
            designation_parts.append(bien.modele)
        bien_designation = " ".join(designation_parts) if designation_parts else f"Bien #{bien.id_bien}"

        # --- Construction de la réponse ---
        response_data = HealthScoreResponse(
            bien_id=id_bien,
            bien_designation=bien_designation,
            score=score_final,
            statut=statut,
            valeur_origine=valeur_origine,
            vnc=vnc,
            cout_maintenance_12m=cout_maintenance_12m,
            frequence_pannes_12m=frequence_pannes_12m,
            age_actuel_ans=round(age_actuel_ans, 2),
            duree_vie_totale=duree_vie_totale,
            recommandation=recommandation,
            date_analyse=datetime.now().isoformat()
        )

        # --- Enregistrement de la décision dans la base de données ---
        try:
            decision_record = DecisionIA(
                id_bien=id_bien,
                id_utilisateur=current_user_id, # Utilisation de l'ID utilisateur fourni
                type_decision=TypeDecisionEnum.HEALTH_SCORE,
                score=score_final,
                statut=statut,
                contenu=response_data.dict(), # Sauvegarde de la réponse complète
                source_modele="health_score_rule_based_v1",
                date_creation=datetime.now()
            )
            self.db.add(decision_record)
            self.db.commit()
            self.db.refresh(decision_record)
            logger.info(f"Decision IA enregistrée pour bien ID: {id_bien}")
        except Exception as e:
            # Il est important de logger l'erreur mais de ne pas empêcher la réponse si l'enregistrement échoue
            logger.error(f"Erreur lors de l'enregistrement de la décision IA pour bien {id_bien}: {e}")
            self.db.rollback() # Rollback uniquement pour cette transaction d'insertion

        logger.info(f"Fin du calcul du Health Score pour le bien ID: {id_bien}, score: {score_final}")
        return response_data
