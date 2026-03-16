from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional, List
from datetime import datetime
from ..core.enums import RoleEnum

class UtilisateurBase(BaseModel):
    nom: str
    post_nom: Optional[str] = None
    prenom: str
    email: EmailStr
    telephone: Optional[str] = None

class UtilisateurCreate(UtilisateurBase):
    mot_de_passe: str
    role_ids: List[int] = []

class UtilisateurUpdate(BaseModel):
    nom: Optional[str] = None
    post_nom: Optional[str] = None
    prenom: Optional[str] = None
    email: Optional[EmailStr] = None
    telephone: Optional[str] = None
    mot_de_passe: Optional[str] = None
    actif: Optional[bool] = None
    role_ids: Optional[List[int]] = None

class UtilisateurResponse(UtilisateurBase):
    id_utilisateur: int
    actif: bool
    date_creation: datetime
    derniere_connexion: Optional[datetime] = None
    roles: List[str] = []
    
    model_config = ConfigDict(from_attributes=True)

class ChangementProfil(BaseModel):
    nom: Optional[str] = None
    post_nom: Optional[str] = None
    prenom: Optional[str] = None
    telephone: Optional[str] = None
    ancien_mot_de_passe: Optional[str] = None
    nouveau_mot_de_passe: Optional[str] = None