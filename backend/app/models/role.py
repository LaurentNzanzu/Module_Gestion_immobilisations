from sqlalchemy import Column, Integer, String, Boolean, Table, ForeignKey
from sqlalchemy.orm import relationship
from ..core.database import Base
from ..core.enums import RoleEnum

# Table d'association Role-Permission
role_permissions = Table(
    'role_permissions',
    Base.metadata,
    Column('id_role', Integer, ForeignKey('roles.id_role'), primary_key=True),
    Column('id_permission', Integer, ForeignKey('permissions.id_permission'), primary_key=True)
)

# Table d'association Utilisateur-Role
utilisateur_roles = Table(
    'utilisateur_roles',
    Base.metadata,
    Column('id_utilisateur', Integer, ForeignKey('utilisateurs.id_utilisateur'), primary_key=True),
    Column('id_role', Integer, ForeignKey('roles.id_role'), primary_key=True),
    Column('date_attribution', String)
)

class Role(Base):
    __tablename__ = "roles"
    
    id_role = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nom = Column(String(50), unique=True, nullable=False)  # ADMIN, DG, COMPTABLE, TECHNICIEN
    description = Column(String(255), nullable=True)
    actif = Column(Boolean, default=True)
    
    # Relationships
    utilisateurs = relationship("Utilisateur", secondary=utilisateur_roles, back_populates="roles")
    permissions = relationship("Permission", secondary=role_permissions, back_populates="roles")
    dashboard_widgets = relationship("DashboardWidget", back_populates="role")