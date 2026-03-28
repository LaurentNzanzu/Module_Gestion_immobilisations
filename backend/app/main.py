# -*- coding: utf-8 -*-
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from app.core.database import engine, Base, get_db
from app.core.config import settings

# Import des modèles (nécessaire pour create_all)
import app.models

# Import des routers API
from app.api.endpoints import auth, utilisateurs, roles

app = FastAPI(
    title=settings.APP_NAME,
    description="API de gestion des immobilisations",
    version="1.0.0",
    debug=settings.DEBUG
)

# === Middleware CORS ===
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# === Événement de démarrage : création des tables ===
@app.on_event("startup")
def init_database():
    """Crée les tables dans la base de données (développement uniquement)"""
    try:
        Base.metadata.create_all(bind=engine)
        print("✅ Tables de la base de données créées avec succès")
    except Exception as e:
        print(f"❌ Erreur lors de la création des tables : {e}")
        raise

# === Routes API ===
API_V1_PREFIX = "/api/v1"

# Authentification
app.include_router(auth.router, prefix=API_V1_PREFIX)

# Utilisateurs et rôles
app.include_router(utilisateurs.router, prefix=API_V1_PREFIX)
app.include_router(roles.router, prefix=API_V1_PREFIX)

# === Endpoints de base ===

@app.get("/")
def read_root():
    """Endpoint racine"""
    return {
        "message": "API Gestion des Immobilisations",
        "version": "1.0.0",
        "status": "running",
        "docs": f"{API_V1_PREFIX}/docs"
    }

@app.get("/health")
def health_check():
    """Endpoint de santé"""
    db_status = "unknown"
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception:
        db_status = "disconnected"
    
    return {
        "status": "healthy" if db_status == "connected" else "unhealthy",
        "database": db_status
    }