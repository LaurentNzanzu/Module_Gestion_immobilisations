from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from ...core.database import get_db
from ...schemas.ecriture_comptable import EcritureResponse
from ...services.comptabilite_service import ComptabiliteService
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur
from ...models.bien import Bien
from ...models.ecriture_comptable import EcritureComptable, StatutEcriture

router = APIRouter(prefix="/ecritures", tags=["Ecritures Comptables"])

def check_ecriture_permission(user: Utilisateur) -> bool:
    if not user:
        return False
    role = user.role.nom.upper() if user.role else "USER"
    return role in ["ADMIN", "COMPTABLE", "DG"]

def _get_bien_designation(bien: Optional[Bien]) -> str:
    if not bien:
        return f"Bien #{None}"
    marque = getattr(bien, 'marque', None) or getattr(bien, 'fabricant', None) or ''
    modele = getattr(bien, 'modele', None) or ''
    designation = f"{marque} {modele}".strip()
    return designation if designation else f"Bien #{bien.id_bien}"

@router.get("/non-validees", response_model=List[EcritureResponse])
async def get_ecritures_en_attente(
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_ecriture_permission(current_user):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    service = ComptabiliteService(db)
    ecritures = service.get_ecritures_en_attente()
    
    for ecriture in ecritures:
        bien = db.query(Bien).filter(Bien.id_bien == ecriture.id_bien).first()
        if bien:
            ecriture.bien_designation = _get_bien_designation(bien)
    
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
            ecriture.bien_designation = _get_bien_designation(bien)
    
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
        raise HTTPException(status_code=404, detail="Écriture non trouvée")
    
    bien = db.query(Bien).filter(Bien.id_bien == ecriture.id_bien).first()
    if bien:
        ecriture.bien_designation = _get_bien_designation(bien)
    
    return ecriture

@router.put("/{id_ecriture}", response_model=EcritureResponse)
async def update_ecriture_comptable(
    id_ecriture: int,
    data: dict,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_ecriture_permission(current_user):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    ecriture = db.query(EcritureComptable).filter(EcritureComptable.id_ecriture == id_ecriture).first()
    if not ecriture:
        raise HTTPException(status_code=404, detail="Écriture non trouvée")
    
    if ecriture.statut not in [StatutEcriture.BROUILLON, StatutEcriture.EN_ATTENTE]:
        raise HTTPException(status_code=400, detail="Impossible de modifier une écriture validée")
    
    if "montant" in data:
        ecriture.montant = float(data["montant"])
    if "commentaire" in data:
        ecriture.commentaire = data["commentaire"]
    
    ecriture.date_modification = None
    ecriture.modifie_par = current_user.id
    
    db.commit()
    db.refresh(ecriture)
    
    bien = db.query(Bien).filter(Bien.id_bien == ecriture.id_bien).first()
    if bien:
        ecriture.bien_designation = _get_bien_designation(bien)
    
    return ecriture

@router.get("/journal-export")
async def get_journal_quotidien(
    date: str,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_ecriture_permission(current_user):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    try:
        from datetime import datetime, timedelta
        date_obj = datetime.strptime(date, "%Y-%m-%d").date()
        debut_jour = date_obj
        fin_jour = date_obj + timedelta(days=1)
    except ValueError:
        raise HTTPException(status_code=400, detail="Format de date invalide. Utilisez YYYY-MM-DD")
    
    ecritures = db.query(EcritureComptable).filter(
        EcritureComptable.type_operation == "AMORTISSEMENT",
        EcritureComptable.date_ecriture >= debut_jour,
        EcritureComptable.date_ecriture < fin_jour,
        EcritureComptable.statut == "VALIDEE"
    ).order_by(EcritureComptable.numero_piece).all()
    
    result = []
    for e in ecritures:
        bien = db.query(Bien).filter(Bien.id_bien == e.id_bien).first()
        result.append({
            "numero_piece": e.numero_piece,
            "date": e.date_ecriture.strftime("%Y-%m-%d") if e.date_ecriture else None,
            "compte_debit": e.compte_debit,
            "compte_credit": e.compte_credit,
            "montant": e.montant,
            "libelle": e.libelle,
            "bien_reference": _get_bien_designation(bien) if bien else None
        })
    
    return result