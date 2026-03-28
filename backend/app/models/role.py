# -*- coding: utf-8 -*-
"""
Modèle représentant un rôle utilisateur dans le système RBAC
"""
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, Table, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base
from .permission import role_permissions  # ← Import de la table d'association
import logging

logger = logging.getLogger(__name__)


class Role(Base):
    """
    Modèle représentant un rôle utilisateur (ADMIN, DG, COMPTABLE, TECHNICIEN, CAISSE)
    """
    __tablename__ = "roles"

    # === Champs de la table ===
    # ⚠️ IMPORTANT : Doit s'appeler 'id_role' pour correspondre aux ForeignKeys
    id_role = Column(Integer, primary_key=True, index=True, autoincrement=True)
    
    nom = Column(String(50), unique=True, nullable=False, index=True)  # Ex: "ADMIN"
    description = Column(Text, nullable=True)
    actif = Column(Boolean, default=True, nullable=False)
    
    # === Timestamps ===
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), nullable=True)

    # === Relations ===
    # Many-to-Many avec Permission via table d'association
    permissions = relationship(
        "Permission",
        secondary=role_permissions,
        back_populates="roles"
    )
    
    # One-to-Many avec Utilisateur
    utilisateurs = relationship(
        "Utilisateur",
        back_populates="role",
        foreign_keys="Utilisateur.role_id"
    )

    # === Méthodes utilitaires ===
    def __repr__(self):
        return f"<Role(id_role={self.id_role}, nom='{self.nom}', actif={self.actif})>"

    def to_dict(self):
        return {
            "id": self.id_role,
            "nom": self.nom,
            "description": self.description,
            "actif": self.actif,
            "permissions": [p.nom for p in self.permissions]
        }

    @staticmethod
    def get_next_id(db) -> int:
        """Calcule le prochain ID disponible (méthode personnalisée)"""
        try:
            last = db.query(Role).order_by(Role.id_role.desc()).first()
            return last.id_role + 1 if last and last.id_role else 1
        except:
            return 1