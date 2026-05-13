from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from ...core.database import get_db
from ...schemas.amortissement import AmortissementCreate, AmortissementUpdate, AmortissementResponse, PlanAmortissementRow, StatistiquesAmortissements
from ...services.amortissement_service import AmortissementService
from ...services.comptabilite_service import ComptabiliteService
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur
from ...models.bien import Bien
from ...models.amortissement import Amortissement

router = APIRouter(prefix="/amortissements", tags=["Amortissements"])

def check_amortissement_permission(user: Utilisateur, action: str) -> bool:
    if not user:
        return False
    role = user.role.nom.upper() if user.role else "USER"
    if role in ["ADMIN", "DG"]:
        return True
    if role == "COMPTABLE" and action in ["view", "create", "edit"]:
        return True
    return action == "view"

@router.post("/", response_model=AmortissementResponse, status_code=status.HTTP_201_CREATED)
async def calculer_et_enregistrer_amortissement(
    data: AmortissementCreate,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_amortissement_permission(current_user, "create"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")

    bien = db.query(Bien).filter(Bien.id_bien == data.id_bien).first()
    if not bien:
        raise HTTPException(status_code=404, detail="Bien non trouvé")

    service = AmortissementService(db)
    compt_service = ComptabiliteService(db)

    try:
        amort = service.creer_amortissement(data, bien.type_bien)
        compt_service.generer_ecriture_dotation(amort, bien.type_bien)
        return amort
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/bien/{bien_id}", response_model=List[AmortissementResponse])
async def get_historique_amortissements(
    bien_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_amortissement_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")

    service = AmortissementService(db)
    return service.get_historique_par_bien(bien_id)

@router.get("/plan/{bien_id}", response_model=List[PlanAmortissementRow])
async def get_plan_amortissement(
    bien_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_amortissement_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")

    service = AmortissementService(db)
    return service.get_plan_amortissement(bien_id)

@router.get("/statistiques", response_model=StatistiquesAmortissements)
async def get_statistiques_amortissements(
    annee: Optional[int] = Query(None, description="Année pour les statistiques"),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_amortissement_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")

    service = AmortissementService(db)
    return service.get_statistiques(annee)

@router.get("/ecarts-fiscaux")
async def get_ecarts_fiscaux(
    annee: int = Query(..., description="Année fiscale"),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_amortissement_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")

    service = AmortissementService(db)
    return service.get_ecarts_fiscaux(annee)
@router.get("/", response_model=List[AmortissementResponse])
async def get_all_amortissements(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_amortissement_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    amortissements = db.query(Amortissement).order_by(Amortissement.date_creation.desc()).offset(skip).limit(limit).all()
    return amortissements

@router.get("/composants/{bien_id}")
async def get_amortissement_composants(
    bien_id: int,
    exercice: int = Query(..., description="Exercice comptable"),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_amortissement_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")

    service = AmortissementService(db)
    base_fiscale = service.get_base_fiscale(bien_id)
    return service.calculer_amortissement_composants(bien_id, exercice, base_fiscale)