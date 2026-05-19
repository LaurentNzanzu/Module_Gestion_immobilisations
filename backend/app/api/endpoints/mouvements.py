from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from ...core.database import get_db
from ...schemas.mouvement import MouvementCreate, MouvementUpdate, MouvementResponse, MouvementListResponse
from ...services.mouvement_service import MouvementService
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur

router = APIRouter(prefix="/mouvements", tags=["Mouvements"])

def check_mouvement_permission(user: Utilisateur, action: str, type_mouvement: Optional[str] = None) -> bool:
    """
    Contrôle d'accès RBAC pour les mouvements.
    
    TECHNICIEN: TRANSFERT, AFFECTATION, RETOUR
    COMPTABLE: CESSION, SORTIE
    ADMIN/DG: Tout
    """
    if not user:
        return False
    
    role = user.role.nom.upper() if user.role else "USER"
    
    # ADMIN et DG ont tous les droits
    if role in ["ADMIN", "DG"]:
        return True
    
    # COMPTABLE peut faire CESSION et SORTIE
    if role == "COMPTABLE" and action in ["create", "view"]:
        if type_mouvement in ["CESSION", "SORTIE"] or action == "view":
            return True
    
    # TECHNICIEN peut faire TRANSFERT, AFFECTATION, RETOUR
    if role == "TECHNICIEN" and action in ["create", "view"]:
        if type_mouvement in ["TRANSFERT", "AFFECTATION", "RETOUR"] or action == "view":
            return True
    
    # Vue seule pour certains rôles
    if action == "view" and role in ["COMPTABLE", "TECHNICIEN"]:
        return True
    
    return False

@router.post("/", response_model=MouvementResponse, status_code=status.HTTP_201_CREATED)
async def creer_mouvement(
    data: MouvementCreate,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Créer un nouveau mouvement de bien"""
    # Vérification RBAC
    if not check_mouvement_permission(current_user, "create", data.type_mouvement.value):
        raise HTTPException(
            status_code=403, 
            detail=f"Permissions insuffisantes pour créer un mouvement de type {data.type_mouvement.value}"
        )
    
    service = MouvementService(db)
    
    try:
        # ✅ id_utilisateur vient automatiquement du token (règle 3)
        mouvement = service.creer_mouvement(data, current_user.id)
        return mouvement
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail="Erreur interne lors de la création du mouvement")

@router.get("/bien/{id_bien}", response_model=List[MouvementResponse])
async def get_mouvements_by_bien(
    id_bien: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Historique complet des mouvements d'un bien spécifique"""
    if not check_mouvement_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    service = MouvementService(db)
    mouvements = service.get_mouvements_by_bien(id_bien, skip, limit)
    
    # Enrichir les réponses avec les infos du bien et de l'utilisateur
    for mvt in mouvements:
        if mvt.bien:
            mvt.bien_designation = f"{getattr(mvt.bien, 'marque', '') or getattr(mvt.bien, 'fabricant', '')} {getattr(mvt.bien, 'modele', '')}".strip()
        if mvt.utilisateur:
            mvt.utilisateur_nom = f"{mvt.utilisateur.prenom} {mvt.utilisateur.nom}"
    
    return mouvements

@router.get("/", response_model=MouvementListResponse)
async def get_all_mouvements(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    type_mouvement: Optional[str] = Query(None, description="Filtrer par type de mouvement"),
    date_debut: Optional[str] = Query(None, description="Date de début (YYYY-MM-DD)"),
    date_fin: Optional[str] = Query(None, description="Date de fin (YYYY-MM-DD)"),
    id_bien: Optional[int] = Query(None, description="Filtrer par ID de bien"),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Liste tous les mouvements avec filtres optionnels"""
    if not check_mouvement_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    # Parser les dates si fournies
    date_debut_dt = datetime.strptime(date_debut, "%Y-%m-%d") if date_debut else None
    date_fin_dt = datetime.strptime(date_fin, "%Y-%m-%d") if date_fin else None
    
    service = MouvementService(db)
    mouvements = service.get_all_mouvements(
        skip=skip,
        limit=limit,
        type_mouvement=type_mouvement,
        date_debut=date_debut_dt,
        date_fin=date_fin_dt,
        id_bien=id_bien
    )
    
    # Compter le total pour la pagination
    total_query = service.get_all_mouvements(
        type_mouvement=type_mouvement,
        date_debut=date_debut_dt,
        date_fin=date_fin_dt,
        id_bien=id_bien
    )
    total = len(total_query)  # Pour simplifier, en prod utiliser count()
    
    # Enrichir les réponses
    for mvt in mouvements:
        if mvt.bien:
            mvt.bien_designation = f"{getattr(mvt.bien, 'marque', '') or getattr(mvt.bien, 'fabricant', '')} {getattr(mvt.bien, 'modele', '')}".strip()
        if mvt.utilisateur:
            mvt.utilisateur_nom = f"{mvt.utilisateur.prenom} {mvt.utilisateur.nom}"
    
    return MouvementListResponse(
        total=total,
        page=(skip // limit) + 1,
        page_size=limit,
        mouvements=mouvements
    )

@router.get("/{id_mouvement}", response_model=MouvementResponse)
async def get_mouvement(
    id_mouvement: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Récupérer les détails d'un mouvement spécifique"""
    if not check_mouvement_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    service = MouvementService(db)
    mouvement = service.get_mouvement(id_mouvement)
    
    if not mouvement:
        raise HTTPException(status_code=404, detail="Mouvement non trouvé")
    
    # Enrichir la réponse
    if mouvement.bien:
        mouvement.bien_designation = f"{getattr(mouvement.bien, 'marque', '') or getattr(mouvement.bien, 'fabricant', '')} {getattr(mouvement.bien, 'modele', '')}".strip()
    if mouvement.utilisateur:
        mouvement.utilisateur_nom = f"{mouvement.utilisateur.prenom} {mouvement.utilisateur.nom}"
    
    return mouvement

@router.put("/{id_mouvement}", response_model=MouvementResponse)
async def update_mouvement(
    id_mouvement: int,
    data: MouvementUpdate,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Mettre à jour un mouvement (seuls certains champs sont modifiables)"""
    if not check_mouvement_permission(current_user, "edit"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    service = MouvementService(db)
    mouvement = service.update_mouvement(id_mouvement, data)
    
    if not mouvement:
        raise HTTPException(status_code=404, detail="Mouvement non trouvé")
    
    return mouvement

@router.get("/statistiques")
async def get_statistiques(
    annee: Optional[int] = Query(None, description="Année pour les statistiques"),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Statistiques agrégées des mouvements"""
    if not check_mouvement_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    service = MouvementService(db)
    return service.get_statistiques_mouvements(annee)