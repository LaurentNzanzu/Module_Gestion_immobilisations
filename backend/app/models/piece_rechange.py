from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from ..core.database import Base

class PieceRechange(Base):
    __tablename__ = "pieces_rechange"

    id_piece = Column(Integer, primary_key=True, index=True)
    reference = Column(String(100), unique=True, nullable=False, index=True)
    designation = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    prix_achat = Column(Float, nullable=False)
    prix_vente = Column(Float, nullable=True)
    stock_actuel = Column(Integer, default=0)
    stock_minimum = Column(Integer, default=5)
    compatible_avec = Column(String(200), nullable=True)
    fournisseur_principal = Column(String(200), nullable=True)
    delai_livraison_jours = Column(Integer, default=7)
    est_active = Column(Boolean, default=True)
    date_creation = Column(DateTime, default=datetime.utcnow)

    # Relations
    lignes_besoin = relationship("LigneBesoin", back_populates="piece")

    #RELATION IA DECISIONS (Phase 13)
    decisions_ia = relationship(
        "DecisionIA",
        back_populates="piece",
        cascade="all, delete-orphan",
        lazy="select",
        foreign_keys="[DecisionIA.id_piece]"
    )

    def est_en_stock_insuffisant(self) -> bool:
        """Vérifie si le stock est en dessous du seuil minimum"""
        return self.stock_actuel < self.stock_minimum