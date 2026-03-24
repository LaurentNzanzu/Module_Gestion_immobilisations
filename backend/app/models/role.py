# -*- coding: utf-8 -*-
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base
import logging

logger = logging.getLogger(__name__)


class Role(Base):
    """
    Modèle représentant un rôle utilisateur dans le système RBAC.
    Rôles possibles : ADMIN, DG, COMPTABLE, TECHNICIEN, CAISSE
    """
    __tablename__ = "roles"

    # === Champs de la table ===
    id = Column(Integer, primary_key=True, index=True)  # Géré manuellement via get_next_id()
    nom = Column(String(50), unique=True, nullable=False, index=True)  # Ex: "ADMIN", "DG"
    description = Column(Text, nullable=True)  # Description détaillée du rôle
    actif = Column(Boolean, default=True, nullable=False)  # Le rôle est-il actif ?
    
    # === Timestamps automatiques ===
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), nullable=True)

    # === Relations ===
    # Un rôle peut avoir plusieurs utilisateurs
    utilisateurs = relationship("Utilisateur", back_populates="role", cascade="all, delete-orphan")

    # === Méthodes utilitaires ===
    def __repr__(self):
        return f"<Role(id={self.id}, nom='{self.nom}', actif={self.actif})>"

    def to_dict(self):
        """Convertit le rôle en dictionnaire pour les réponses API"""
        return {
            "id": self.id,
            "nom": self.nom,
            "description": self.description,
            "actif": self.actif,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }

    @staticmethod
    def get_next_id(db) -> int:
        """
        Calcule le prochain ID disponible pour un nouveau rôle.
        Méthode personnalisée (pas d'autoincrement SQL).
        
        Args:
            db: Session SQLAlchemy
            
        Returns:
            int: Le prochain ID disponible
        """
        try:
            # Récupérer le rôle avec l'ID le plus élevé
            last_role = db.query(Role).order_by(Role.id.desc()).first()
            if last_role and last_role.id:
                return last_role.id + 1
            return 1  # Premier rôle
        except Exception as e:
            logger.error(f"Erreur lors du calcul du prochain ID pour Role: {e}")
            raise