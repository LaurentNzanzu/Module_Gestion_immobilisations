# backend/app/schemas/decision_ia.py
from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional, Dict, Any
from enum import Enum

class TypeDecisionEnum(str, Enum):
    HEALTH_SCORE = "HEALTH_SCORE"
    PREDICTION_PANNE = "PREDICTION_PANNE"
    ACHAT_RECOMMENDE = "ACHAT_RECOMMENDE"
    DECISION_STRATEGIQUE = "DECISION_STRATEGIQUE"
    SCAN_PIECE = "SCAN_PIECE"

class DecisionIABase(BaseModel):
    id_bien: Optional[int] = None
    id_piece: Optional[int] = None
    type_decision: TypeDecisionEnum
    contenu: Dict[str, Any]

class DecisionIACreate(DecisionIABase):
    pass

class DecisionIAUpdate(BaseModel):
    contenu: Optional[Dict[str, Any]] = None

class DecisionIAResponse(BaseModel):
    id_decision: int
    id_bien: Optional[int]
    id_piece: Optional[int]
    type_decision: TypeDecisionEnum
    score: Optional[float]
    statut: Optional[str]
    contenu: Dict[str, Any]
    date_generation: datetime
    source_modele: Optional[str]

    model_config = ConfigDict(from_attributes=True)

# --- Schémas spécifiques pour les contenus ---
class HealthScoreData(BaseModel):
    score: float
    statut: str
    vnc: float
    cout_maintenance_12m: float
    frequence_pannes_12m: int
    recommandation: str

class PredictionPanneData(BaseModel):
    probabilite_panne_30j: float
    probabilite_panne_90j: float
    date_prevision_panne: str
    type_panne_predite: str
    intervention_recommandee: str
    cout_estime: float

class AchatRecommandeData(BaseModel):
    stock_actuel: int
    stock_estime_60j: int
    action: str
    quantite_recommandee: int
    meilleur_prix: float
    fournisseur: str
    economie_estimee: float

class DecisionStrategiqueData(BaseModel):
    decision: str
    delai: str
    cout_conserver_annuel: float
    cout_remplacer_annuel: float
    economie_annuelle: float
    raisons: list[str]
    actions_suggerees: list[str]

class ScanPieceData(BaseModel):
    piece_identifiee: dict
    alternatives: list[dict]