# backend/app/models/decision_ia.py
from sqlalchemy import Column, Integer, String, Text, DateTime, Float, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from ..core.database import Base

# Définition de l'Enumération pour le type de décision
from sqlalchemy import Enum as SQLEnum
import enum

class TypeDecisionEnum(enum.Enum):
    HEALTH_SCORE = "HEALTH_SCORE"
    # Ajouter d'autres types si nécessaire à l'avenir

class DecisionIA(Base):
    __tablename__ = 'decisions_ia'

    id = Column(Integer, primary_key=True, index=True)
    id_bien = Column(Integer, ForeignKey('biens.id_bien'), nullable=False) # Utilisation de 'biens' et 'id_bien'
    id_utilisateur = Column(Integer, ForeignKey('utilisateurs.id'), nullable=False) # Utilisation de 'utilisateurs' et 'id'
    type_decision = Column(SQLEnum(TypeDecisionEnum), nullable=False)
    score = Column(Float) # Peut être le score de santé ou autre indicateur
    statut = Column(String(50)) # EXCELLENT, SURVEILLE, CRITIQUE, URGENT
    contenu = Column(Text) # Contenu JSON de la décision complète
    source_modele = Column(String(100)) # Nom du modèle ou de la règle utilisée
    date_creation = Column(DateTime, default=datetime.utcnow)

    # Relations
    # Supposant que les modèles 'Bien' et 'Utilisateur' existent
    bien = relationship("Bien", back_populates="decisions_ia") # back_populates correspond à 'decisions_ia' dans Bien
    utilisateur = relationship("Utilisateur", back_populates="decisions_ia_generees") # back_populates correspond à 'decisions_ia_generees' dans Utilisateur
