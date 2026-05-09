from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class PieceRechangeBase(BaseModel):
    reference: str = Field(..., min_length=1, max_length=100)
    designation: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    prix_achat: float = Field(..., gt=0)
    prix_vente: Optional[float] = None
    compatible_avec: Optional[str] = None
    fournisseur_principal: Optional[str] = None
    delai_livraison_jours: int = Field(default=7, ge=1, le=90)

class PieceRechangeCreate(PieceRechangeBase):
    stock_actuel: int = 0
    stock_minimum: int = 5

class PieceRechangeUpdate(BaseModel):
    prix_achat: Optional[float] = Field(None, gt=0)
    stock_actuel: Optional[int] = Field(None, ge=0)
    stock_minimum: Optional[int] = Field(None, ge=0)
    est_active: Optional[bool] = None

class PieceRechangeResponse(PieceRechangeBase):
    id_piece: int
    stock_actuel: int
    stock_minimum: int
    est_active: bool
    date_creation: datetime

    class Config:
        from_attributes = True