from sqlalchemy.orm import Session
from typing import Optional, List
from ..models.piece_rechange import PieceRechange
from ..schemas.piece_rechange import PieceRechangeCreate, PieceRechangeUpdate

class PieceService:
    def __init__(self, db: Session):
        self.db = db

    def create_piece(self, data: PieceRechangeCreate) -> PieceRechange:
        piece = PieceRechange(**data.model_dump())
        self.db.add(piece)
        self.db.commit()
        self.db.refresh(piece)
        return piece

    def get_all_pieces(self, skip: int = 0, limit: int = 100, est_active: Optional[bool] = None) -> List[PieceRechange]:
        query = self.db.query(PieceRechange)
        if est_active is not None:
            query = query.filter(PieceRechange.est_active == est_active)
        return query.offset(skip).limit(limit).all()

    def get_piece(self, id_piece: int) -> Optional[PieceRechange]:
        return self.db.query(PieceRechange).filter(PieceRechange.id_piece == id_piece).first()

    def update_piece(self, id_piece: int, data: PieceRechangeUpdate) -> Optional[PieceRechange]:
        piece = self.get_piece(id_piece)
        if not piece:
            return None
        update_data = data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(piece, field, value)
        self.db.commit()
        self.db.refresh(piece)
        return piece

    def delete_piece(self, id_piece: int) -> bool:
        piece = self.get_piece(id_piece)
        if not piece:
            return False
        piece.est_active = False
        self.db.commit()
        return True

    def get_pieces_stock_insuffisant(self) -> List[PieceRechange]:
        return self.db.query(PieceRechange).filter(
            PieceRechange.est_active == True,
            PieceRechange.stock_actuel < PieceRechange.stock_minimum
        ).all()