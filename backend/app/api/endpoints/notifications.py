from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ...core.database import get_db
from ...schemas.notification import NotificationResponse
from ...services.notification_service import NotificationService
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur

router = APIRouter(prefix="/notifications", tags=["Notifications"])

@router.get("/", response_model=List[NotificationResponse])
async def get_notifications(
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    return NotificationService(db).get_historique(current_user.id, limit=50)

@router.get("/non-lues/count")
async def get_unread_count(
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    return {"count": NotificationService(db).get_non_lues_count(current_user.id)}

@router.patch("/{id}/lu", response_model=NotificationResponse)
async def mark_as_read(
    id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    service = NotificationService(db)
    notif = service.marquer_comme_lue(id, current_user.id)
    if not notif:
        raise HTTPException(status_code=404, detail="Notification introuvable")
    return notif

@router.post("/tout-marquer-lu")
async def mark_all_read(
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    count = NotificationService(db).marquer_tout_comme_lu(current_user.id)
    return {"message": f"{count} notification(s) marquée(s) comme lue(s)"}