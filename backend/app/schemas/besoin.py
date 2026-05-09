from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List
from enum import Enum

class StatutBesoinEnum(str, Enum):
    BROUILLON = "BROUILLON"
    EN_VALIDATION = "EN_VALIDATION"
    DG_VALIDE = "DG_VALIDE"
    COMPTABLE_VALIDE = "COMPTABLE_VALIDE"
    CAISSE_VALIDE = "CAISSE_VALIDE"
    REJETE = "REJETE"
    APPROUVEE = "APPROUVEE"

class LigneBesoinCreate(BaseModel):
    id_piece: int
    quantite: int = Field(..., ge=1)

class BesoinCreate(BaseModel):
    id_panne: int
    observations: Optional[str] = None
    lignes: List[LigneBesoinCreate] = Field(..., min_length=1)

class BesoinUpdate(BaseModel):
    observations: Optional[str] = None
    statut: Optional[StatutBesoinEnum] = None

class LigneBesoinResponse(BaseModel):
    id_ligne: int
    id_piece: int
    reference_piece: str
    designation_piece: str
    quantite: int
    prix_unitaire: float
    prix_total: float

    class Config:
        from_attributes = True

class BesoinResponse(BaseModel):
    id_besoin: int
    id_panne: int
    numero_demande: str
    date_creation: datetime
    montant_total: float
    statut: StatutBesoinEnum
    observations: Optional[str] = None
    lignes: List[LigneBesoinResponse]

    class Config:
        from_attributes = True