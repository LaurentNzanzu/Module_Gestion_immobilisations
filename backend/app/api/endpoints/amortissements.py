# backend/app/api/endpoints/amortissements.py
from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import datetime
from ...core.database import get_db
from ...schemas.amortissement import AmortissementCreate, AmortissementUpdate, AmortissementResponse, PlanAmortissementRow, StatistiquesAmortissements
from ...services.amortissement_service import AmortissementService
from ...services.comptabilite_service import ComptabiliteService
from ...services.audit_service import AuditService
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
    current_user: Utilisateur = Depends(get_current_user),
    request: Request = None
):
    if not check_amortissement_permission(current_user, "create"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    bien = db.query(Bien).filter(Bien.id_bien == data.id_bien).first()
    if not bien:
        raise HTTPException(status_code=404, detail="Bien non trouvé")

    service = AmortissementService(db)
    compt_service = ComptabiliteService(db)
    audit_service = AuditService(db)

    try:
        amort = service.creer_amortissement(data, bien.type_bien)
        compt_service.generer_ecriture_dotation(amort, bien.type_bien)
        
        # Enregistrer l'audit
        audit_service.log_create(
            user_id=current_user.id,
            table_name="amortissements",
            record_id=amort.id_amortissement,
            new_values={
                "id_bien": data.id_bien,
                "exercice": data.exercice,
                "methode": data.methode.value if hasattr(data.methode, 'value') else str(data.methode),
                "dotation": float(amort.annuite_comptable) if amort.annuite_comptable else None
            },
            request=request
        )
        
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
    categorie: Optional[str] = Query(None, description="Filtrer par catégorie de bien"),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_amortissement_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    query = db.query(Amortissement).options(
        joinedload(Amortissement.bien)
    ).order_by(Amortissement.date_creation.desc())
    
    if categorie:
        query = query.join(Bien).filter(Bien.type_bien == categorie)
    
    return query.offset(skip).limit(limit).all()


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


@router.post("/{bien_id}/depreciation")
async def appliquer_depreciation(
    bien_id: int,
    data: dict,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user),
    request: Request = None
):
    if not check_amortissement_permission(current_user, "edit"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    service = AmortissementService(db)
    audit_service = AuditService(db)

    try:
        amort = service.appliquer_depreciation(
            bien_id,
            data["nouvelle_valeur"],
            data.get("motif", ""),
            datetime.fromisoformat(data["date_depreciation"])
        )
        
        # Enregistrer l'audit
        audit_service.log_create(
            user_id=current_user.id,
            table_name="amortissements",
            record_id=amort.id_amortissement,
            new_values={
                "id_bien": bien_id,
                "type": "DEPRECIATION",
                "nouvelle_valeur": data["nouvelle_valeur"],
                "motif": data.get("motif", "")
            },
            request=request
        )
        
        return {"message": "Dépréciation appliquée avec succès", "amortissement": amort}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/ecritures/{id_ecriture}")
async def update_ecriture_comptable(
    id_ecriture: int,
    data: dict,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user),
    request: Request = None
):
    if not check_amortissement_permission(current_user, "edit"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    from ...models.ecriture_comptable import EcritureComptable, StatutEcriture
    
    ecriture = db.query(EcritureComptable).filter(EcritureComptable.id_ecriture == id_ecriture).first()
    if not ecriture:
        raise HTTPException(status_code=404, detail="Écriture non trouvée")
    
    if ecriture.statut not in [StatutEcriture.BROUILLON, StatutEcriture.EN_ATTENTE]:
        raise HTTPException(status_code=400, detail="Impossible de modifier une écriture validée")
    
    audit_service = AuditService(db)
    old_values = {"montant": ecriture.montant, "commentaire": ecriture.commentaire}
    
    if "montant" in data:
        ecriture.montant = float(data["montant"])
    if "commentaire" in data:
        ecriture.commentaire = data["commentaire"]
    
    ecriture.date_modification = datetime.utcnow()
    ecriture.modifie_par = current_user.id
    
    db.commit()
    db.refresh(ecriture)
    
    # Enregistrer l'audit
    audit_service.log_update(
        user_id=current_user.id,
        table_name="ecritures_comptables",
        record_id=id_ecriture,
        old_values=old_values,
        new_values={"montant": ecriture.montant, "commentaire": ecriture.commentaire},
        request=request
    )
    
    return ecriture


@router.get("/ecritures/journal-export")
async def get_journal_quotidien(
    date: str = Query(..., description="Date au format YYYY-MM-DD"),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_amortissement_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    try:
        date_obj = datetime.strptime(date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Format de date invalide. Utilisez YYYY-MM-DD")
    
    from ...models.ecriture_comptable import EcritureComptable
    
    ecritures = db.query(EcritureComptable).filter(
        EcritureComptable.type_operation == "AMORTISSEMENT",
        EcritureComptable.date_creation >= date_obj,
        EcritureComptable.date_creation < date_obj.replace(day=date_obj.day+1) if date_obj.day < 28 else None,
        EcritureComptable.statut == "VALIDEE"
    ).order_by(EcritureComptable.numero_piece).all()
    
    return [
        {
            "numero_piece": e.numero_piece,
            "date": e.date_creation.strftime("%Y-%m-%d"),
            "compte_debit": e.compte_debit,
            "compte_credit": e.compte_credit,
            "montant": e.montant,
            "libelle": e.libelle,
            "bien_reference": e.bien_reference if hasattr(e, 'bien_reference') else None
        }
        for e in ecritures
    ]


@router.get("/regles")
async def get_regles_amortissement(
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if not check_amortissement_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = AmortissementService(db)
    return service.get_regles_configuration()