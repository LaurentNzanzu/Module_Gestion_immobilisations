# -*- coding: utf-8 -*-
"""
Modèle pour les permissions - Contrôle d'accès granulaire
"""
from sqlalchemy import Column, Integer, String, Boolean, Table, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base


# =============================================================================
# TABLE D'ASSOCIATION MANY-TO-MANY : Role ↔ Permission
# =============================================================================
role_permissions = Table(
    'role_permissions',
    Base.metadata,
    # ⚠️ Ces noms doivent correspondre EXACTEMENT aux PK des tables référencées
    Column('id_role', Integer, ForeignKey('roles.id_role'), primary_key=True),
    Column('id_permission', Integer, ForeignKey('permissions.id_permission'), primary_key=True)
)


# =============================================================================
# CLASSE Permission
# =============================================================================
class Permission(Base):
    """
    Modèle représentant une permission dans le système RBAC.
    Une permission = un module + une action (ex: "biens:create")
    """
    __tablename__ = "permissions"
    
    # === Champs de la table ===
    # ⚠️ IMPORTANT : Doit s'appeler 'id_permission' pour correspondre aux ForeignKeys
    id_permission = Column(Integer, primary_key=True, index=True, autoincrement=True)
    
    nom = Column(String(100), unique=True, nullable=False, index=True)  # Ex: "biens:create"
    description = Column(String(255), nullable=True)
    module = Column(String(50), nullable=False)  # Ex: "biens", "utilisateurs"
    action = Column(String(20), nullable=False)  # Ex: "create", "read", "update", "delete"
    actif = Column(Boolean, default=True)
    
    # === Relations ===
    roles = relationship(
        "Role",
        secondary=role_permissions,
        back_populates="permissions"
    )
    
    # === Méthodes utilitaires ===
    def __repr__(self):
        return f"<Permission(id_permission={self.id_permission}, nom='{self.nom}')>"
    
    def to_dict(self):
        return {
            "id": self.id_permission,
            "nom": self.nom,
            "module": self.module,
            "action": self.action,
            "actif": self.actif
        }
    
    @staticmethod
    def get_next_id(db) -> int:
        """Calcule le prochain ID disponible"""
        try:
            last = db.query(Permission).order_by(Permission.id_permission.desc()).first()
            return last.id_permission + 1 if last and last.id_permission else 1
        except:
            return 1