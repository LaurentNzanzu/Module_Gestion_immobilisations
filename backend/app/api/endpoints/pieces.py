# backend/app/api/endpoints/pieces.py
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from ...core.database import get_db
from ...schemas.piece_rechange import PieceRechangeCreate, PieceRechangeUpdate, PieceRechangeResponse
from ...services.piece_service import PieceService
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur

router = APIRouter(prefix="/pieces", tags=["Pièces de rechange"])

def check_piece_permission(user: Utilisateur, action: str) -> bool:
    if not user:
        return False
    role = user.role.nom.upper() if user.role else "USER"
    if role in ["ADMIN", "DG", "COMPTABLE"]:
        return True
    return action == "view"


# ========== ROUTES FIXES (SANS PARAMÈTRE DYNAMIQUE) ==========

@router.get("/recherche", response_model=PieceRechangeResponse)
async def rechercher_par_designation(
    q: str = Query(..., min_length=1, description="Désignation à rechercher"),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Recherche une pièce par désignation (recherche partielle)"""
    if not check_piece_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    if not q or len(q.strip()) < 1:
        raise HTTPException(status_code=400, detail="Le terme de recherche est requis")
    
    service = PieceService(db)
    piece = service.rechercher_par_designation(q.strip())
    
    if not piece:
        raise HTTPException(status_code=404, detail=f"Aucune pièce trouvée pour '{q}'")
    
    return piece


@router.get("/scan/{numero_serie}", response_model=PieceRechangeResponse)
async def rechercher_par_numero_serie(
    numero_serie: str,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Recherche une pièce par numéro de série (scan)"""
    if not check_piece_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    if not numero_serie or len(numero_serie.strip()) < 1:
        raise HTTPException(status_code=400, detail="Le numéro de série est requis")
    
    service = PieceService(db)
    piece = service.rechercher_par_numero_serie(numero_serie.strip())
    
    if not piece:
        raise HTTPException(status_code=404, detail=f"Aucune pièce trouvée pour le numéro de série '{numero_serie}'")
    
    return piece


# ========== ROUTES AVEC PARAMÈTRES DYNAMIQUES ==========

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
    """Récupère une pièce par son ID (doit être après les routes fixes)"""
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