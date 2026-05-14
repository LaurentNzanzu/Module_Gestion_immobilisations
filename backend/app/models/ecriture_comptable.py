from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean, Text, Enum as SQLEnum
from sqlalchemy.orm import relationship
from datetime import datetime
from ..core.database import Base
import enum


class TypeOperationEnum(enum.Enum):
    DOTATION_AMORTISSEMENT = "DOTATION_AMORTISSEMENT"
    CESSION = "CESSION"
    REPRISE = "REPRISE"
    DEPRECIATION = "DEPRECIATION"


class StatutEcriture(enum.Enum):
    BROUILLON = "BROUILLON"
    VALIDEE = "VALIDEE"
    REJETEE = "REJETEE"
    MODIFIEE = "MODIFIEE"


class EcritureComptable(Base):
    __tablename__ = "ecritures_comptables"
    id_ecriture = Column(Integer, primary_key=True, index=True)
    id_bien = Column(Integer, ForeignKey("biens.id_bien", ondelete="CASCADE"), nullable=False)
    id_amortissement = Column(Integer, ForeignKey("amortissements.id_amortissement"), nullable=True)
    date_ecriture = Column(DateTime, nullable=False)
    exercice = Column(Integer, nullable=False)
    type_operation = Column(SQLEnum(TypeOperationEnum), nullable=False)
    statut = Column(SQLEnum(StatutEcriture), default=StatutEcriture.BROUILLON)
    libelle = Column(Text)
    compte_debit = Column(String(20), nullable=False)
    compte_credit = Column(String(20), nullable=False)
    montant = Column(Float, nullable=False)
    montant_original = Column(Float, nullable=True)  # Sauvegarde du montant calculé
    motif_modification = Column(Text, nullable=True)  # Motif si ajustement manuel
    details_calcul = Column(Text, nullable=True)  # Stockage du calcul détaillé pour audit
    piece_justificative = Column(String(100))
    validee = Column(Boolean, default=False)
    date_validation = Column(DateTime)
    id_validateur = Column(Integer, ForeignKey("utilisateurs.id"), nullable=True)
    id_modificateur = Column(Integer, ForeignKey("utilisateurs.id"), nullable=True)
    date_modification = Column(DateTime, nullable=True)

    bien = relationship("Bien", back_populates="ecritures_comptables")
    amortissement = relationship("Amortissement", back_populates="ecritures")
    validateur = relationship("Utilisateur", foreign_keys=[id_validateur])
    modificateur = relationship("Utilisateur", foreign_keys=[id_modificateur])