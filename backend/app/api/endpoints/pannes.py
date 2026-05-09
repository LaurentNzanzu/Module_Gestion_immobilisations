from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from ...core.database import get_db
from ...schemas.panne import PanneCreate, PanneUpdate, PanneResponse
from ...services.panne_service import PanneService
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur
from ...models.panne import StatutPanne

router = APIRouter(prefix="/pannes", tags=["Pannes"])

def check_panne_permission(user: Utilisateur, action: str) -> bool:
    if not user: return False
    role = user.role.nom.upper() if user.role else "USER"
    if role in ["ADMIN", "DG"]: return True
    if role == "TECHNICIEN" and action in ["view", "create", "update"]: return True
    if role == "COMPTABLE" and action in ["view"]: return True
    return action == "view"

@router.post("/", response_model=PanneResponse, status_code=status.HTTP_201_CREATED)
async def declarer_panne(
    data: PanneCreate,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_panne_permission(current_user, "create"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = PanneService(db)
    try:
        return service.declarer_panne(data, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.get("/bien/{bien_id}", response_model=List[PanneResponse])
async def get_pannes_by_bien(
    bien_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_panne_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = PanneService(db)
    return service.get_pannes_by_bien(bien_id)

@router.get("/mes-pannes", response_model=List[PanneResponse])
async def get_mes_pannes(
    statut: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if current_user.role.nom.upper() != "TECHNICIEN":
        raise HTTPException(status_code=403, detail="Seul un technicien peut voir ses pannes")
    service = PanneService(db)
    return service.get_pannes_by_technicien(current_user.id, statut)

@router.get("/actives", response_model=List[PanneResponse])
async def get_pannes_actives(
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_panne_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = PanneService(db)
    return service.get_pannes_actives()

@router.get("/{panne_id}", response_model=PanneResponse)
async def get_panne(
    panne_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_panne_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = PanneService(db)
    panne = service.get_panne(panne_id)
    if not panne:
        raise HTTPException(status_code=404, detail="Panne non trouvée")
    return panne

@router.put("/{panne_id}", response_model=PanneResponse)
async def update_panne(
    panne_id: int,
    data: PanneUpdate,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_panne_permission(current_user, "update"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = PanneService(db)
    panne = service.update_panne(panne_id, data)
    if not panne:
        raise HTTPException(status_code=404, detail="Panne non trouvée")
    return panne

@router.patch("/{panne_id}/statut", response_model=PanneResponse)
async def changer_statut_panne(
    panne_id: int,
    statut: StatutPanne,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_panne_permission(current_user, "update"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = PanneService(db)
    panne = service.changer_statut(panne_id, statut)
    if not panne:
        raise HTTPException(status_code=404, detail="Panne non trouvée")
    return panne