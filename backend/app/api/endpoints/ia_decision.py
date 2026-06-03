# backend/app/api/endpoints/ia_decision.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional
from ...core.database import get_db
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur # Assurez-vous que ce modèle est importé
from ...services.ia_decision_service import IADecisionService
from ...schemas.decision_ia import HealthScoreResponse # Assurez-vous que ce schéma est importé
from ...core.enums import RoleEnum # Assurez-vous que vos rôles sont définis ici
#from ...core.permissions import check_ia_permission # Assurez-vous que cette fonction de vérification de permission existe

router = APIRouter(prefix="/ia", tags=["IA Decision"])

@router.get("/health-score/{bien_id}", response_model=HealthScoreResponse)
async def get_health_score(
    bien_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """
    Calcule et retourne le Health Score pour un bien spécifique.
    """
    # Vérification des permissions - Seuls certains rôles peuvent accéder
    # Remplacez 'check_ia_permission' par la logique appropriée ou vérifiez explicitement le rôle
    if current_user.role not in [RoleEnum.ADMIN, RoleEnum.DG, RoleEnum.COMPTABLE]:
         raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permissions insuffisantes")

    service = IADecisionService(db)
    try:
        result = service.calculer_health_score(id_bien, current_user.id) # Utilisation de current_user.id
        return result
    except ValueError as e: # Lever par le service si le bien n'est pas trouvé
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        print(f"Erreur serveur lors du calcul du Health Score: {e}") # Log pour debug
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Erreur interne du serveur")
