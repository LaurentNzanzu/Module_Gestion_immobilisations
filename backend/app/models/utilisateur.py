from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from ..core.database import Base
from ..core.enums import RoleEnum

class Utilisateur(Base):
    __tablename__ = "utilisateurs"
    
    id_utilisateur = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nom = Column(String(100), nullable=False)
    post_nom = Column(String(100), nullable=True)
    prenom = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    telephone = Column(String(20), nullable=True)
    mot_de_passe = Column(String(255), nullable=False)
    actif = Column(Boolean, default=True)
    date_creation = Column(DateTime, default=datetime.utcnow)
    derniere_connexion = Column(DateTime, nullable=True)
    
    # Relationships
    roles = relationship("Role", secondary="utilisateur_roles", back_populates="utilisateurs")
    pannes_declarees = relationship("Panne", foreign_keys="Panne.id_technicien", back_populates="technicien")
    maintenances = relationship("Maintenance", back_populates="technicien")
    notifications = relationship("Notification", back_populates="utilisateur")
    audit_logs = relationship("JournalAudit", back_populates="utilisateur")
    
    def has_role(self, role_name: RoleEnum) -> bool:
        return any(role.nom == role_name.value for role in self.roles)
    
    def get_primary_role(self) -> str:
        if self.roles:
            return self.roles[0].nom
        return "TECHNICIEN"