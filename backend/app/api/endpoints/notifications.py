# backend/app/api/endpoints/notifications.py
from fastapi import APIRouter, Depends, HTTPException, Query, Path
from sqlalchemy.orm import Session
from typing import List, Optional
from ...core.database import get_db
from ...schemas.notification import NotificationResponse
from ...services.notification_service import NotificationService
from ...core.security import get_current_user
from ...models.utilisateur import Utilisateur

router = APIRouter(prefix="/notifications", tags=["Notifications"])

@router.get("/", response_model=List[NotificationResponse])
async def get_notifications(
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Récupère les notifications selon le rôle de l'utilisateur"""
    service = NotificationService(db)
    role = current_user.role.nom.upper() if current_user.role else "USER"
    
    # ADMIN et DG voient toutes les notifications
    if role in ["ADMIN", "DG"]:
        notifications = service.get_all_notifications_for_admin(limit)
    else:
        # Les autres utilisateurs voient uniquement leurs propres notifications
        notifications = service.get_notifications_by_user(current_user.id, limit)
    
    return notifications

@router.get("/non-lues/count")
async def get_unread_count(
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Compte les notifications non lues de l'utilisateur"""
    return {"count": NotificationService(db).get_non_lues_count(current_user.id)}

@router.patch("/{id_notification}/lu")
async def mark_as_read(
    id_notification: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    service = NotificationService(db)
    success = service.marquer_comme_lue(id_notification, current_user.id)
    
    if not success:
        raise HTTPException(status_code=404, detail="Notification introuvable")
    
    return {"success": True, "message": "Notification marquée comme lue"}

@router.post("/tout-marquer-lu")
async def mark_all_read(
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    count = NotificationService(db).marquer_tout_comme_lu(current_user.id)
    return {"message": f"{count} notification(s) marquée(s) comme lue(s)"}