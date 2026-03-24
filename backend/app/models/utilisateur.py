# -*- coding: utf-8 -*-
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base
import logging

logger = logging.getLogger(__name__)


class Utilisateur(Base):
    """
    Modèle représentant un utilisateur du système.
    Chaque utilisateur est associé à un rôle (RBAC).
    """
    __tablename__ = "utilisateurs"

    # === Champs de la table ===
    id = Column(Integer, primary_key=True, index=True)  # Géré manuellement via get_next_id()
    
    # Informations personnelles
    email = Column(String(100), unique=True, nullable=False, index=True)
    nom = Column(String(100), nullable=False)
    post_nom = Column(String(100), nullable=True)  # Optionnel selon contexte
    prenom = Column(String(100), nullable=False)
    telephone = Column(String(20), nullable=True)
    
    # Sécurité
    mot_de_passe = Column(String(255), nullable=False)  # Hashé, jamais en clair
    est_actif = Column(Boolean, default=True, nullable=False)  # Compte activé/désactivé
    
    # Clé étrangère vers le rôle
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False)
    
    # === Timestamps automatiques ===
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), nullable=True)
    last_login = Column(DateTime(timezone=True), nullable=True)  # Dernière connexion

    # === Relations ===
    # Chaque utilisateur a un rôle
    role = relationship("Role", back_populates="utilisateurs")

    # === Méthodes utilitaires ===
    def __repr__(self):
        return f"<Utilisateur(id={self.id}, email='{self.email}', role='{self.role.nom if self.role else 'N/A'}')>"

    def to_dict(self, include_sensitive: bool = False):
        """
        Convertit l'utilisateur en dictionnaire pour les réponses API.
        
        Args:
            include_sensitive: Si True, inclut le mot de passe hashé (pour admin uniquement)
        """
        data = {
            "id": self.id,
            "email": self.email,
            "nom": self.nom,
            "post_nom": self.post_nom,
            "prenom": self.prenom,
            "telephone": self.telephone,
            "est_actif": self.est_actif,
            "role_id": self.role_id,
            "role_nom": self.role.nom if self.role else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "last_login": self.last_login.isoformat() if self.last_login else None
        }
        if include_sensitive:
            data["mot_de_passe_hash"] = self.mot_de_passe
        return data

    def has_role(self, role_name: str) -> bool:
        """
        Vérifie si l'utilisateur possède un rôle spécifique.
        
        Args:
            role_name: Nom du rôle à vérifier (ex: "ADMIN", "DG")
            
        Returns:
            bool: True si l'utilisateur a ce rôle
        """
        return self.role and self.role.nom.upper() == role_name.upper()

    @staticmethod
    def get_next_id(db) -> int:
        """
        Calcule le prochain ID disponible pour un nouvel utilisateur.
        Méthode personnalisée (pas d'autoincrement SQL).
        
        Args:
            db: Session SQLAlchemy
            
        Returns:
            int: Le prochain ID disponible
        """
        try:
            # Récupérer l'utilisateur avec l'ID le plus élevé
            last_user = db.query(Utilisateur).order_by(Utilisateur.id.desc()).first()
            if last_user and last_user.id:
                return last_user.id + 1
            return 1  # Premier utilisateur
        except Exception as e:
            logger.error(f"Erreur lors du calcul du prochain ID pour Utilisateur: {e}")
            raise