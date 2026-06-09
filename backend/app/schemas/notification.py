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
    ALERTE_FIN_ECHANCE_MAINTENANCE = "ALERTE_FIN_ECHANCE_MAINTENANCE"
    ALERTE_VNC_ZERO = "ALERTE_VNC_ZERO"
    RAPPEL_AMORTISSEMENT_MANQUANT = "RAPPEL_AMORTISSEMENT_MANQUANT"
    DECISION_IA_HEALTH_SCORE = "DECISION_IA_HEALTH_SCORE"
    DECISION_IA_STRATEGIQUE = "DECISION_IA_STRATEGIQUE"
    DECISION_IA_ACHAT = "DECISION_IA_ACHAT"
    MOUVEMENT_CREE = "MOUVEMENT_CREE"
    AMORTISSEMENT_CALCULE = "AMORTISSEMENT_CALCULE"

class NotificationResponse(BaseModel):
    id_notification: int
    type_notification: TypeNotificationEnum
    titre: str
    contenu: str
    lien_action: Optional[str] = None
    date_creation: datetime
    
    @property
    def id(self) -> int:
        """Compatibilité frontend"""
        return self.id_notification
    
    model_config = ConfigDict(from_attributes=True)

class NotificationUpdate(BaseModel):
    est_lu: bool = True