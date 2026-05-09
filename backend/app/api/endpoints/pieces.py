from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from ...core.database import get_db
from ...schemas.piece_rechange import PieceRechangeCreate, PieceRechangeUpdate, PieceRechangeResponse
from ...services.piece_service import PieceService
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur

router = APIRouter(prefix="/pieces", tags=["Pièces de rechange"])

def check_piece_permission(user: Utilisateur, action: str) -> bool:
    if not user: return False
    role = user.role.nom.upper() if user.role else "USER"
    if role in ["ADMIN", "DG", "COMPTABLE"]: return True
    return action == "view"

@router.post("/", response_model=PieceRechangeResponse, status_code=status.HTTP_201_CREATED)
async def create_piece(
    data: PieceRechangeCreate,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_piece_permission(current_user, "create"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = PieceService(db)
    return service.create_piece(data)

@router.get("/", response_model=List[PieceRechangeResponse])
async def get_pieces(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    est_active: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_piece_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = PieceService(db)
    return service.get_all_pieces(skip, limit, est_active)

@router.get("/{piece_id}", response_model=PieceRechangeResponse)
async def get_piece(
    piece_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_piece_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = PieceService(db)
    piece = service.get_piece(piece_id)
    if not piece:
        raise HTTPException(status_code=404, detail="Pièce non trouvée")
    return piece

@router.put("/{piece_id}", response_model=PieceRechangeResponse)
async def update_piece(
    piece_id: int,
    data: PieceRechangeUpdate,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_piece_permission(current_user, "update"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = PieceService(db)
    piece = service.update_piece(piece_id, data)
    if not piece:
        raise HTTPException(status_code=404, detail="Pièce non trouvée")
    return piece

@router.delete("/{piece_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_piece(
    piece_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_piece_permission(current_user, "delete"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = PieceService(db)
    if not service.delete_piece(piece_id):
        raise HTTPException(status_code=404, detail="Pièce non trouvée")