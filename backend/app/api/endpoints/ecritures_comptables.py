from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ...core.database import get_db
from ...schemas.ecriture_comptable import EcritureResponse
from ...services.comptabilite_service import ComptabiliteService
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur
from ...models.bien import Bien
from ...models.ecriture_comptable import EcritureComptable


router = APIRouter(prefix="/ecritures", tags=["Ecritures Comptables"])

def check_ecriture_permission(user: Utilisateur) -> bool:
    if not user:
        return False
    role = user.role.nom.upper() if user.role else "USER"
    return role in ["ADMIN", "COMPTABLE", "DG"]

@router.get("/non-validees", response_model=List[EcritureResponse])
async def get_ecritures_en_attente(
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_ecriture_permission(current_user):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")

    service = ComptabiliteService(db)
    ecritures = service.get_non_validees()

    for ecriture in ecritures:
        bien = db.query(Bien).filter(Bien.id_bien == ecriture.id_bien).first()
        if bien:
            ecriture.bien_designation = f"{bien.marque or bien.fabricant} {bien.modele or ''}".strip()

    return ecritures

@router.get("/", response_model=List[EcritureResponse])
async def get_all_ecritures(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_ecriture_permission(current_user):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")

    ecritures = db.query(EcritureComptable).order_by(EcritureComptable.date_ecriture.desc()).offset(skip).limit(limit).all()
    for ecriture in ecritures:
        bien = db.query(Bien).filter(Bien.id_bien == ecriture.id_bien).first()
        if bien:
            ecriture.bien_designation = f"{bien.marque or bien.fabricant} {bien.modele or ''}".strip()
    return ecritures

@router.post("/{id_ecriture}/valider", response_model=EcritureResponse)
async def valider_ecriture(
    id_ecriture: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_ecriture_permission(current_user):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")

    service = ComptabiliteService(db)
    ecriture = service.valider_ecriture(id_ecriture, current_user.id)
    if not ecriture:
        raise HTTPException(status_code=404, detail="Ecriture non trouvée")

    bien = db.query(Bien).filter(Bien.id_bien == ecriture.id_bien).first()
    if bien:
        ecriture.bien_designation = f"{bien.marque or bien.fabricant} {bien.modele or ''}".strip()
    return ecriture