from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict
from ...core.database import get_db
from ...services.ia_decision_service import IADecisionService
from ...schemas.decision_ia import DecisionIAResponse # Assurez-vous que ce schema existe
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur

router = APIRouter(prefix="/ia", tags=["IA Décision"])

def check_ia_permission(user: Utilisateur) -> bool:
    """Vérifie si l'utilisateur a le droit d'accéder aux fonctionnalités IA"""
    if not user:
        return False
    # ADMIN, DG et COMPTABLE ont accès à l'IA
    role = user.role.nom.upper() if user.role else "USER"
    return role in ["ADMIN", "DG", "COMPTABLE"]

@router.get("/health-score/{bien_id}", response_model=dict)
async def get_health_score(
    bien_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Calcule le score de santé d'un bien spécifique"""
    if not check_ia_permission(current_user):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes pour accéder à l'IA")
    
    service = IADecisionService(db)
    try:
        return service.calculer_health_score(bien_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.get("/recommandations/parc", response_model=List[dict])
async def get_recommandations_parc(
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Obtient les recommandations pour l'ensemble du parc"""
    if not check_ia_permission(current_user):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes pour accéder à l'IA")
    
    service = IADecisionService(db)
    return service.get_recommandations_parc()

@router.get("/predictions/panne/{bien_id}", response_model=dict)
async def get_prediction_panne(
    bien_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Prédit la prochaine panne probable pour un bien"""
    if not check_ia_permission(current_user):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes pour accéder à l'IA")
    
    service = IADecisionService(db)
    try:
        return service.generer_prediction_panne(bien_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.get("/pieces/alertes-achat", response_model=List[dict])
async def get_alertes_achat(
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Obtient les alertes d'achat de pièces critiques"""
    if not check_ia_permission(current_user):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes pour accéder à l'IA")
    
    service = IADecisionService(db)
    return service.generer_alertes_achat_pieces()

@router.get("/decision/{bien_id}", response_model=dict)
async def get_decision_strategique(
    bien_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Génère une décision stratégique (conserver/remplacer) pour un bien"""
    if not check_ia_permission(current_user):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes pour accéder à l'IA")
    
    service = IADecisionService(db)
    try:
        return service.generer_decision_strategique(bien_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

# Endpoint simulé pour le scan de pièces (à connecter avec un modèle CV plus tard)
@router.post("/pieces/scan", response_model=dict)
async def scan_piece(
    data: dict, # Attend une image base64 ou référence
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Simule l'identification d'une pièce par image"""
    if not check_ia_permission(current_user):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes pour accéder à l'IA")
    
    # TODO: Intégrer ici le modèle de Computer Vision
    return {
        "piece_identifiee": {
            "reference": "FILTRE-H-001",
            "designation": "Filtre à huile"
        },
        "alternatives": [
            {
                "nom": "Filtre Premium Pro",
                "fournisseur": "MecaShop",
                "prix": 4200,
                "note": 4.8,
                "score_global": 92
            }
        ]
    }