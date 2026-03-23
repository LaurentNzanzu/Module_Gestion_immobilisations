from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import Optional

class Settings(BaseSettings):
    # === Base de données ===
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = "@@@@"  # ← Changez par votre mot de passe
    POSTGRES_SERVER: str = "localhost"
    POSTGRES_PORT: str = "5432"
    POSTGRES_DB: str = "gestion_immobilisationsDB"
    
    # Construction de l'URL de connexion
    @property
    def DATABASE_URL(self) -> str:
        return f"postgresql://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@{self.POSTGRES_SERVER}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
    
    # === Sécurité JWT ===
    SECRET_KEY: str = "Ton_Code_Securite_3000"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    # === Application ===
    APP_NAME: str = "Gestion Immobilisations"
    DEBUG: bool = True
    
    class Config:
        env_file = ".env"
        case_sensitive = True

@lru_cache()
def get_settings() -> Settings:
    return Settings()

settings = get_settings()