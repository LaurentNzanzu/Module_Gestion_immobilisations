from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from ...core.database import get_db
from ...schemas.amortissement import AmortissementCreate, AmortissementUpdate, AmortissementResponse
from ...services.amortissement_service import AmortissementService
from ...services.comptabilite_service import ComptabiliteService
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur

router = APIRouter(prefix="/amortissements", tags=["Amortissements"])

@router.post("/", response_model=AmortissementResponse, status_code=status.HTTP_201_CREATED)
async def calculer_et_enregistrer_amortissement(
    data: AmortissementCreate,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    bien = db.query(Bien).filter(Bien.id_bien == data.id_bien).first()
    if not bien: raise HTTPException(status_code=404, detail="Bien non trouvé")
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
    service = AmortissementService(db)
    return service.db.query(service.db.query(Amortissement).filter(Amortissement.id_bien == bien_id).all())

@router.get("/plan/{bien_id}")
async def get_plan_amortissement(
    bien_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    service = AmortissementService(db)
    return service.get_plan_amortissement(bien_id)