from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional, List
from enum import Enum

class MethodeEnum(str, Enum):
    LINEAIRE = "LINEAIRE"
    DEGRESSIF = "DEGRESSIF"
    UNITE_PRODUCTION = "UNITE_PRODUCTION"
    COMPOSANTS = "COMPOSANTS"
    SPECIFIQUE_OKAPI = "SPECIFIQUE_OKAPI"

class StatutEnum(str, Enum):
    EN_COURS = "EN_COURS"
    TERMINE = "TERMINE"
    SUSPENDU = "SUSPENDU"

class AmortissementCreate(BaseModel):
    id_bien: int
    exercice: int
    methode: MethodeEnum
    valeur_origine: float
    valeur_residuelle: float = 0.0
    duree_vie_comptable_ans: int
    duree_vie_fiscale_ans: int
    coefficient_deg: Optional[float] = None
    unites_totales_prevues: Optional[int] = None
    unites_consommees_exercice: Optional[int] = None
    date_debut: datetime
    duree_fournisseur: Optional[int] = None
    jours_ouvres_mois: int = 26

class AmortissementUpdate(BaseModel):
    statut: Optional[StatutEnum] = None

class AmortissementResponse(BaseModel):
    id_amortissement: int
    id_bien: int
    exercice: int
    methode: MethodeEnum
    annuite_comptable: float
    annuite_fiscale: float
    ecart_a_reintegrer: float
    cumul_comptable: float
    cumul_fiscal: float
    valeur_nette_comptable: float
    valeur_nette_fiscale: float
    statut: StatutEnum
    date_creation: datetime
    model_config = ConfigDict(from_attributes=True)