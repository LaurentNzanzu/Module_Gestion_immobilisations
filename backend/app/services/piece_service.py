# backend/app/services/piece_service.py
from sqlalchemy.orm import Session
from typing import Optional, List
import re
from ..models.piece_rechange import PieceRechange, TypeCompatible
from ..schemas.piece_rechange import PieceRechangeCreate, PieceRechangeUpdate

class PieceService:
    def __init__(self, db: Session):
        self.db = db

    def _generate_serie_number(self) -> str:
        """Génère un numéro de série unique au format SERIE + 8 chiffres"""
        last_piece = self.db.query(PieceRechange).order_by(PieceRechange.id_piece.desc()).first()
        
        if last_piece and last_piece.numero_serie:
            numbers = re.findall(r'\d+', last_piece.numero_serie)
            if numbers:
                last_num = int(numbers[0])
                new_num = last_num + 1
            else:
                new_num = 1
        else:
            new_num = 1
        
        return f"SERIE{str(new_num).zfill(8)}"

    def create_piece(self, data: PieceRechangeCreate) -> PieceRechange:
        piece_data = data.model_dump()
        
        if not piece_data.get('numero_serie'):
            piece_data['numero_serie'] = self._generate_serie_number()
        
        piece = PieceRechange(**piece_data)
        self.db.add(piece)
        self.db.commit()
        self.db.refresh(piece)
        return piece

    def get_piece(self, id_piece: int) -> Optional[PieceRechange]:
        return self.db.query(PieceRechange).filter(PieceRechange.id_piece == id_piece).first()

    def get_piece_by_serie(self, numero_serie: str) -> Optional[PieceRechange]:
        return self.db.query(PieceRechange).filter(PieceRechange.numero_serie == numero_serie).first()

    def get_all_pieces(self, skip: int = 0, limit: int = 100, est_active: Optional[bool] = None) -> List[PieceRechange]:
        query = self.db.query(PieceRechange)
        if est_active is not None:
            query = query.filter(PieceRechange.est_active == est_active)
        return query.offset(skip).limit(limit).all()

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

    # Recherche par numéro de série (exact)
    def rechercher_par_numero_serie(self, numero_serie: str) -> Optional[PieceRechange]:
        if not numero_serie:
            return None
        return self.db.query(PieceRechange).filter(
            PieceRechange.numero_serie == numero_serie
        ).first()

    # Recherche par désignation (première correspondance)
    def rechercher_par_designation(self, designation: str) -> Optional[PieceRechange]:
        if not designation:
            return None
        return self.db.query(PieceRechange).filter(
            PieceRechange.designation.ilike(f'%{designation}%')
        ).first()