from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ...core.database import get_db
from ...schemas.composant import ComposantCreate, ComposantUpdate, ComposantResponse, ComposantListResponse
from ...services.composant_service import ComposantService
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur
from ...models.bien import Bien

router = APIRouter(prefix="/composants", tags=["Composants"])

def check_composant_permission(user: Utilisateur, action: str) -> bool:
    if not user: return False
    role = user.role.nom.upper() if user.role else "USER"
    if role in ["ADMIN", "DG"]: return True
    if role == "COMPTABLE" and action in ["view", "create", "update", "delete"]: return True
    if role == "TECHNICIEN" and action == "view": return True
    return action == "view"

@router.post("/", response_model=ComposantResponse, status_code=status.HTTP_201_CREATED)
async def create_composant(data: ComposantCreate, db: Session = Depends(get_db), current_user: Utilisateur = Depends(get_current_user)):
    if not check_composant_permission(current_user, "create"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = ComposantService(db)
    try:
        return service.create_composant(data)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.get("/bien/{bien_id}", response_model=ComposantListResponse)
async def get_composants_by_bien(bien_id: int, db: Session = Depends(get_db), current_user: Utilisateur = Depends(get_current_user)):
    if not check_composant_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = ComposantService(db)
    composants = service.get_composants_by_bien(bien_id)
    return ComposantListResponse(total=len(composants), composants=composants)

@router.get("/{composant_id}", response_model=ComposantResponse)
async def get_composant(composant_id: int, db: Session = Depends(get_db), current_user: Utilisateur = Depends(get_current_user)):
    if not check_composant_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = ComposantService(db)
    composant = service.get_composant(composant_id)
    if not composant:
        raise HTTPException(status_code=404, detail="Composant non trouvé")
    return composant

@router.put("/{composant_id}", response_model=ComposantResponse)
async def update_composant(composant_id: int, data: ComposantUpdate, db: Session = Depends(get_db), current_user: Utilisateur = Depends(get_current_user)):
    if not check_composant_permission(current_user, "update"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = ComposantService(db)
    composant = service.update_composant(composant_id, data)
    if not composant:
        raise HTTPException(status_code=404, detail="Composant non trouvé")
    return composant

@router.delete("/{composant_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_composant(composant_id: int, db: Session = Depends(get_db), current_user: Utilisateur = Depends(get_current_user)):
    if not check_composant_permission(current_user, "delete"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    service = ComposantService(db)
    if not service.delete_composant(composant_id):
        raise HTTPException(status_code=404, detail="Composant non trouvé")

@router.get("/bien/{bien_id}/analyse")
async def analyse_composants_bien(bien_id: int, db: Session = Depends(get_db), current_user: Utilisateur = Depends(get_current_user)):
    if not check_composant_permission(current_user, "view"):
        raise HTTPException(status_code=403, detail="Permissions insuffisantes")
    
    service = ComposantService(db)
    bien = db.query(Bien).filter(Bien.id_bien == bien_id).first()
    if not bien:
        raise HTTPException(status_code=404, detail="Bien non trouvé")
        
    composants = service.get_composants_by_bien(bien_id)
    somme_composants = service.get_valeur_totale_composants(bien_id)
    valeur_structure = float(bien.prix_acquisition) - somme_composants
    
    return {
        "bien_id": bien_id,
        "bien_designation": f"{bien.marque or ''} {bien.modele or ''}".strip() or f"Bien {bien_id}",
        "valeur_totale_bien": float(bien.prix_acquisition),
        "valeur_totale_composants": somme_composants,
        "valeur_structure": valeur_structure,
        "nombre_composants": len(composants),
        "composants": [
            {
                "id": c.id_composant,
                "designation": c.designation,
                "valeur": c.valeur,
                "pourcentage": round((c.valeur / float(bien.prix_acquisition)) * 100, 2) if bien.prix_acquisition > 0 else 0,
                "duree_vie_ans": c.duree_vie_ans
            } for c in composants
        ],
        "conformite_ohada": {
            "est_conforme": len(composants) > 0,
            "message": "Bien décomposé en composants" if len(composants) > 0 else "Aucun composant défini (amortissement global recommandé)"
        }
    }