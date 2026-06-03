# backend/app/api/endpoints/ia_decision.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Dict, Any, List
from ...core.database import get_db
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur
from ...services.ia_decision_service import IADecisionService

router = APIRouter(prefix="/ia", tags=["IA Decision"])

def check_ia_permission(user: Utilisateur) -> bool:
    if not user:
        return False
    role = user.role.nom.upper() if user.role else "USER"
    return role in ["ADMIN", "DG", "COMPTABLE"]

@router.get("/health-score/{bien_id}", response_model=Dict[str, Any])
async def get_health_score(
    bien_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_ia_permission(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permissions insuffisantes. Accès réservé à ADMIN, DG et COMPTABLE."
        )

    service = IADecisionService(db)
    try:
        result = service.calculer_health_score(bien_id, current_user.id)
        return result
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        print(f"Erreur serveur lors du calcul du Health Score: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur interne du serveur"
        )

@router.get("/recommandations/parc", response_model=List[Dict[str, Any]])
async def get_recommandations_parc(
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_ia_permission(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permissions insuffisantes. Accès réservé à ADMIN, DG et COMPTABLE."
        )

    service = IADecisionService(db)
    try:
        result = service.generer_recommandations_parc(current_user.id)
        return result
    except Exception as e:
        print(f"Erreur lors de la génération des recommandations: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur interne du serveur"
        )