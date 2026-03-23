from fastapi import FastAPI
from sqlalchemy import text
from app.core.database import engine, get_db
from app.core.config import settings

app = FastAPI(
    title=settings.APP_NAME,
    debug=settings.DEBUG
)

@app.get("/")
def root():
    return {"message": "API Gestion Immobilisations - OK"}

@app.get("/test-db")
def test_db():
    """Endpoint de test de connexion à la base de données"""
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
        return {
            "status": "error",
            "message": str(e)
        }, 500

@app.get("/health")
def health_check():
    """Endpoint de santé globale"""
    db_ok = True
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except:
        db_ok = False
    
    return {
        "status": "healthy" if db_ok else "unhealthy",
        "database": "connected" if db_ok else "disconnected"
    }