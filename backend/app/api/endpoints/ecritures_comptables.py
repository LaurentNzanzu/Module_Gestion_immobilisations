from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ...core.database import get_db
from ...schemas.ecriture_comptable import EcritureResponse
from ...services.comptabilite_service import ComptabiliteService
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur

router = APIRouter(prefix="/ecritures", tags=["Ecritures Comptables"])

@router.get("/non-validees", response_model=List[EcritureResponse])
async def get_ecritures_en_attente(
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    service = ComptabiliteService(db)
    return service.get_non_validees()

@router.post("/{id_ecriture}/valider", response_model=EcritureResponse)
async def valider_ecriture(
    id_ecriture: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    service = ComptabiliteService(db)
    ecriture = service.valider_ecriture(id_ecriture, current_user.id)
    if not ecriture:
        raise HTTPException(status_code=404, detail="Ecriture non trouvée")
    return ecriture