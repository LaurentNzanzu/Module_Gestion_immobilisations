from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional
from enum import Enum

class TypeNotificationEnum(str, Enum):
    BESOIN_CREE = "BESOIN_CREE"
    BESOIN_VALIDE = "BESOIN_VALIDE"
    BESOIN_REJETE = "BESOIN_REJETE"
    MAINTENANCE_PLANIFIEE = "MAINTENANCE_PLANIFIEE"
    ALERTE_STOCK = "ALERTE_STOCK"

class NotificationResponse(BaseModel):
    id_notification: int
    id: int
    type_notification: TypeNotificationEnum
    titre: str
    contenu: str
    lien_action: Optional[str] = None
    est_lu: bool
    date_creation: datetime
    model_config = ConfigDict(from_attributes=True)

class NotificationUpdate(BaseModel):
    est_lu: bool = True