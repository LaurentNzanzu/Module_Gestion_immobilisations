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

class EcritureComptable(Base):
    __tablename__ = "ecritures_comptables"
    id_ecriture = Column(Integer, primary_key=True, index=True)
    id_bien = Column(Integer, ForeignKey("biens.id_bien", ondelete="CASCADE"), nullable=False)
    id_amortissement = Column(Integer, ForeignKey("amortissements.id_amortissement"), nullable=True)
    date_ecriture = Column(DateTime, nullable=False)
    exercice = Column(Integer, nullable=False)
    type_operation = Column(SQLEnum(TypeOperationEnum), nullable=False)
    libelle = Column(Text)
    compte_debit = Column(String(20), nullable=False)
    compte_credit = Column(String(20), nullable=False)
    montant = Column(Float, nullable=False)
    piece_justificative = Column(String(100))
    validee = Column(Boolean, default=False)
    date_validation = Column(DateTime)
    id_validateur = Column(Integer, ForeignKey("utilisateurs.id"), nullable=True)

    bien = relationship("Bien", back_populates="ecritures_comptables")
    amortissement = relationship("Amortissement", back_populates="ecritures")
    validateur = relationship("Utilisateur", foreign_keys=[id_validateur])