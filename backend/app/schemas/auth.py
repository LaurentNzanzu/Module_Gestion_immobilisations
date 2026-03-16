from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime

class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    exp: Optional[datetime] = None

class LoginRequest(BaseModel):
    email: EmailStr
    mot_de_passe: str

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class UserResponse(BaseModel):
    id_utilisateur: int
    nom: str
    post_nom: Optional[str] = None
    prenom: str
    email: str
    telephone: Optional[str] = None
    actif: bool
    roles: List[str] = []
    date_creation: datetime
    derniere_connexion: Optional[datetime] = None
    
    class Config:
        from_attributes = True

class LoginResponse(BaseModel):
    token: Token
    user: UserResponse