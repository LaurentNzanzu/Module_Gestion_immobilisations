from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import Optional
from ...core.database import get_db
from ...services.qr_code_service import QRCodeService
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur
import os
import uuid

router = APIRouter(prefix="/api/qr-code", tags=["QR Code"])

@router.post("/generate/{bien_id}")
async def generate_qr_code_endpoint(
    bien_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Génère et télécharge le QR code d'un bien"""
    from ...models.bien import Bien
    
    bien = db.query(Bien).filter(Bien.id_bien == bien_id).first()
    if not bien:
        raise HTTPException(status_code=404, detail="Bien non trouvé")
    
    qr_service = QRCodeService()
    
    # Créer le dossier QR codes s'il n'existe pas
    qr_dir = "backend/app/qr_codes"
    os.makedirs(qr_dir, exist_ok=True)
    
    # Générer le fichier QR code
    filename = f"qr_{bien.qr_code}.png"
    filepath = os.path.join(qr_dir, filename)
    
    qr_service.save_qr_code_image(bien.qr_code, filepath)
    
    return FileResponse(
        filepath,
        media_type="image/png",
        filename=filename
    )

@router.post("/scan")
async def scan_qr_code(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Scanne un QR code et retourne les informations du bien"""
    from ...models.bien import Bien
    
    # Sauvegarder temporairement le fichier
    temp_dir = "backend/app/temp"
    os.makedirs(temp_dir, exist_ok=True)
    
    temp_filename = f"{uuid.uuid4()}.png"
    temp_filepath = os.path.join(temp_dir, temp_filename)
    
    with open(temp_filepath, "wb") as buffer:
        buffer.write(await file.read())
    
    # Décoder le QR code
    qr_service = QRCodeService()
    qr_data = qr_service.decode_qr_code(temp_filepath)
    
    # Nettoyer le fichier temporaire
    os.remove(temp_filepath)
    
    if not qr_data:
        raise HTTPException(status_code=400, detail="QR code invalide ou non lisible")
    
    # Trouver le bien correspondant
    bien = db.query(Bien).filter(Bien.qr_code == qr_data).first()
    if not bien:
        raise HTTPException(status_code=404, detail="Aucun bien trouvé pour ce QR code")
    
    return {
        "qr_code": qr_data,
        "bien": bien
    }