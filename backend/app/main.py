# -*- coding: utf-8 -*-
from fastapi import FastAPI, HTTPException, status
from sqlalchemy import text
from app.core.database import engine, Base, get_db
from app.core.config import settings
import app.models  # ⚠️ IMPORTANT : Import pour que SQLAlchemy connaisse les modèles

app = FastAPI(
    title=settings.APP_NAME,
    description="API de gestion des immobilisations",
    version="1.0.0",
    debug=settings.DEBUG
)

# === Événement de démarrage : création des tables ===
@app.on_event("startup")
def init_database():
    """
    Crée automatiquement les tables dans la base de données au démarrage.
    ⚠️ À utiliser uniquement en développement. En production, utiliser Alembic pour les migrations.
    """
    try:
        Base.metadata.create_all(bind=engine)
        print("✅ Tables de la base de données créées avec succès")
    except Exception as e:
        print(f"❌ Erreur lors de la création des tables : {e}")
        raise

# === Endpoints de test ===

@app.get("/")
def read_root():
    """Endpoint racine - Vérification que l'API fonctionne"""
    return {
        "message": "API Gestion des Immobilisations",
        "version": "1.0.0",
        "status": "running"
    }

@app.get("/test-db")
def test_database_connection():
    """Test de connexion à la base de données"""
    try:
        with engine.connect() as conn:
            result = conn.execute(text("SELECT 1 as test"))
            value = result.scalar()
        return {
            "status": "connected",
            "database": settings.POSTGRES_DB,
            "result": value
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur de connexion à la base de données : {str(e)}"
        )

@app.get("/health")
def health_check():
    """Endpoint de santé globale de l'application"""
    db_status = "unknown"
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception:
        db_status = "disconnected"
    
    return {
        "status": "healthy" if db_status == "connected" else "unhealthy",
        "database": db_status,
        "app_name": settings.APP_NAME
    }