# backend/app/schemas/decision_ia.py
from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from enum import Enum

class TypeDecisionEnum(str, Enum):
    HEALTH_SCORE = "HEALTH_SCORE"
    # Ajouter d'autres types si nécessaire

class HealthScoreResponse(BaseModel):
    bien_id: int
    bien_designation: str
    score: float
    statut: str
    valeur_origine: float
    vnc: float
    cout_maintenance_12m: float
    frequence_pannes_12m: int
    age_actuel_ans: float
    duree_vie_totale: float
    recommandation: str
    date_analyse: str # Format ISO 8601 string

    class Config:
        orm_mode = True

# Si le schéma pour DecisionIA n'existe pas ailleurs, le définir ici aussi
class DecisionIACreate(BaseModel):
    id_bien: int
    id_utilisateur: int # Utilisation de 'id_utilisateur' dans le schéma d'entrée
    type_decision: TypeDecisionEnum
    score: Optional[float] = None
    statut: Optional[str] = None
    contenu: dict
    source_modele: Optional[str] = None

class DecisionIARead(DecisionIACreate):
    id: int
    date_creation: datetime
    # Ne pas inclure 'id_utilisateur' ici si le frontend utilise 'id'
