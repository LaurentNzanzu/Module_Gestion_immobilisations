import enum
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey, Enum as SQLEnum
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from ..core.database import Base

class TypeNotificationEnum(enum.Enum):
    BESOIN_CREE = "BESOIN_CREE"
    BESOIN_VALIDE = "BESOIN_VALIDE"
    BESOIN_REJETE = "BESOIN_REJETE"
    MAINTENANCE_PLANIFIEE = "MAINTENANCE_PLANIFIEE"
    ALERTE_STOCK = "ALERTE_STOCK"

class Notification(Base):
    __tablename__ = "notifications"
    
    id_notification = Column(Integer, primary_key=True, index=True)
    id_utilisateur = Column(Integer, ForeignKey("utilisateurs.id", ondelete="CASCADE"), nullable=False)
    
    type_notification = Column(SQLEnum(TypeNotificationEnum), nullable=False)
    titre = Column(String(200), nullable=False)
    contenu = Column(Text, nullable=False)
    lien_action = Column(String(500), nullable=True)
    est_lu = Column(Boolean, default=False, nullable=False)
    date_creation = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    # ✅ CORRECTION : utiliser id_utilisateur, pas id
    destinataire = relationship("Utilisateur", back_populates="notifications", foreign_keys=[id_utilisateur])