# backend/app/models/decision_ia.py
from sqlalchemy import Column, Integer, String, Text, DateTime, Float, ForeignKey, Enum as SQLEnum
from sqlalchemy.orm import relationship
from datetime import datetime
from ..core.database import Base
import enum

class TypeDecisionEnum(enum.Enum):
    HEALTH_SCORE = "HEALTH_SCORE"
    PREDICTION_PANNE = "PREDICTION_PANNE"
    ACHAT_RECOMMANDE = "ACHAT_RECOMMANDE"
    DECISION_STRATEGIQUE = "DECISION_STRATEGIQUE"
    SCAN_PIECE = "SCAN_PIECE"

class DecisionIA(Base):
    __tablename__ = "decisions_ia"

    id_decision = Column(Integer, primary_key=True, index=True)
    id_bien = Column(Integer, ForeignKey("biens.id_bien", ondelete="SET NULL"), nullable=True)
    id_piece = Column(Integer, ForeignKey("pieces_rechange.id_piece", ondelete="SET NULL"), nullable=True)
    type_decision = Column(SQLEnum(TypeDecisionEnum), nullable=False)
    score = Column(Float, nullable=True)
    statut = Column(String(50), nullable=True)
    contenu = Column(Text, nullable=False)
    date_generation = Column(DateTime, default=datetime.utcnow, nullable=False)
    source_modele = Column(String(100), nullable=True)

    # ✅ CORRECTION : foreign_keys explicites pour éviter les ambiguïtés
    bien = relationship(
        "Bien", 
        back_populates="decisions_ia",
        foreign_keys=[id_bien]
    )
    piece = relationship(
        "PieceRechange", 
        back_populates="decisions_ia",
        foreign_keys=[id_piece]
    )