from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional
from enum import Enum

class TypeOpEnum(str, Enum):
    DOTATION_AMORTISSEMENT = "DOTATION_AMORTISSEMENT"
    CESSION = "CESSION"
    REPRISE = "REPRISE"
    DEPRECIATION = "DEPRECIATION"

class EcritureCreate(BaseModel):
    id_bien: int
    id_amortissement: Optional[int] = None
    type_operation: TypeOpEnum
    compte_debit: str
    compte_credit: str
    montant: float
    piece_justificative: Optional[str] = None
    libelle: Optional[str] = None
    date_ecriture: datetime
    exercice: int

class EcritureResponse(BaseModel):
    id_ecriture: int
    id_bien: int
    type_operation: TypeOpEnum
    libelle: Optional[str]
    compte_debit: str
    compte_credit: str
    montant: float
    validee: bool
    date_ecriture: datetime
    date_validation: Optional[datetime]
    bien_designation: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)