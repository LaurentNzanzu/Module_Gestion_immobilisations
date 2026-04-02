# backend/app/api/endpoints/biens.py
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from ...core.database import get_db
from ...schemas.bien import BienCreate, BienUpdate, BienResponse, BienListResponse
from ...services.bien_service import BienService
from ...services.qr_code_service import QRCodeService
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur
from ...models.bien import EtatBien  # ✅ Ajout nécessaire pour le patch

router = APIRouter(prefix="/biens", tags=["Biens"])

# ✅ CORRECTION 1 : Argument bien_data: BienCreate
@router.post("/", response_model=BienResponse, status_code=status.HTTP_201_CREATED)
async def create_bien(
    bien_data: BienCreate,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Crée un nouveau bien"""
    service = BienService(db)
    
    if not current_user.has_permission("create_bien"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permissions insuffisantes"
        )
    
    return service.create_bien(bien_data)

@router.get("/", response_model=BienListResponse)
async def get_biens(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    type_bien: Optional[str] = None,
    etat: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Récupère la liste des biens avec filtres"""
    service = BienService(db)
    
    if not current_user.has_permission("view_bien"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permissions insuffisantes"
        )
    
    biens = service.get_all_biens(
        skip=skip, 
        limit=limit,
        type_bien=type_bien,
        etat=etat
    )
    
    total = len(biens)
    
    return BienListResponse(
        total=total,
        page=(skip // limit) + 1,
        page_size=limit,
        biens=biens
    )

@router.get("/{bien_id}", response_model=BienResponse)
async def get_bien(
    bien_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Récupère un bien par son ID"""
    service = BienService(db)
    
    if not current_user.has_permission("view_bien"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permissions insuffisantes"
        )
    
    bien = service.get_bien_by_id(bien_id)
    if not bien:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Bien {bien_id} non trouvé"
        )
    
    return bien

# ✅ CORRECTION 2 : Argument bien_data: BienUpdate
@router.put("/{bien_id}", response_model=BienResponse)
async def update_bien(
    bien_id: int,
    bien_data: BienUpdate,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Met à jour un bien"""
    service = BienService(db)
    
    if not current_user.has_permission("edit_bien"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permissions insuffisantes"
        )
    
    bien = service.update_bien(bien_id, bien_data)
    if not bien:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Bien {bien_id} non trouvé"
        )
    
    return bien

@router.delete("/{bien_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_bien(
    bien_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Supprime un bien"""
    service = BienService(db)
    
    if not current_user.has_permission("delete_bien"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permissions insuffisantes"
        )
    
    if not service.delete_bien(bien_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Bien {bien_id} non trouvé"
        )

@router.get("/{bien_id}/qr-code")
async def get_bien_qr_code(
    bien_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Génère le QR code d'un bien"""
    service = BienService(db)
    
    bien = service.get_bien_by_id(bien_id)
    if not bien:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Bien {bien_id} non trouvé"
        )
    
    qr_service = QRCodeService()
    qr_code_base64 = qr_service.generate_qr_code(bien.qr_code, bien_id)
    
    return {
        "bien_id": bien_id,
        "qr_code": bien.qr_code,
        "image": qr_code_base64
    }

@router.get("/{bien_id}/age")
async def get_bien_age(
    bien_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Calcule l'âge d'un bien"""
    service = BienService(db)
    
    age = service.calculer_age_bien(bien_id)
    if age is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Bien {bien_id} non trouvé"
        )
    
    return {"bien_id": bien_id, "age_years": age}

@router.patch("/{bien_id}/etat")
async def change_bien_etat(
    bien_id: int,
    nouvel_etat: str,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Change l'état d'un bien"""
    service = BienService(db)
    
    if not current_user.has_permission("edit_bien"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permissions insuffisantes"
        )
    
    try:
        # On convertit la string en Enum
        etat = EtatBien(nouvel_etat)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"État invalide. Valeurs possibles: {[e.value for e in EtatBien]}"
        )
    
    bien = service.changer_etat_bien(bien_id, etat)
    if not bien:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Bien {bien_id} non trouvé"
        )
    
    return bien

@router.get("/statistics/summary")
async def get_biens_statistics(
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Retourne des statistiques sur les biens"""
    service = BienService(db)
    return service.get_statistics()