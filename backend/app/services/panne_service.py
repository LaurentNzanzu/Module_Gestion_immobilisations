from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime
from ..models.panne import Panne, StatutPanne
from ..models.bien import Bien
from ..schemas.panne import PanneCreate, PanneUpdate

class PanneService:
    def __init__(self, db: Session):
        self.db = db

    def declarer_panne(self, data: PanneCreate, id_technicien: int) -> Panne:
        """Déclare une nouvelle panne"""
        bien = self.db.query(Bien).filter(Bien.id_bien == data.id_bien).first()
        if not bien:
            raise ValueError(f"Bien {data.id_bien} non trouvé")
        
        panne = Panne(
            id_bien=data.id_bien,
            id_technicien=id_technicien,
            type_panne=data.type_panne,
            priorite=data.priorite,
            description=data.description,
            diagnostic=data.diagnostic,
            statut=StatutPanne.DECLAREE
        )
        self.db.add(panne)
        self.db.commit()
        self.db.refresh(panne)
        
        # Mettre à jour l'état du bien (si la méthode existe)
        # bien.changer_etat_bien("PANNE") 
        # self.db.commit()
        
        return panne

    def get_pannes_by_bien(self, id_bien: int) -> List[Panne]:
        return self.db.query(Panne).filter(Panne.id_bien == id_bien).order_by(Panne.date_declaration.desc()).all()

    def get_pannes_by_technicien(self, id_technicien: int, statut: Optional[str] = None) -> List[Panne]:
        query = self.db.query(Panne).filter(Panne.id_technicien == id_technicien)
        if statut:
            query = query.filter(Panne.statut == statut)
        return query.order_by(Panne.priorite.desc(), Panne.date_declaration.asc()).all()

    def get_panne(self, id_panne: int) -> Optional[Panne]:
        return self.db.query(Panne).filter(Panne.id_panne == id_panne).first()

    def update_panne(self, id_panne: int, data: PanneUpdate) -> Optional[Panne]:
        panne = self.get_panne(id_panne)
        if not panne:
            return None
        update_data = data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(panne, field, value)
        self.db.commit()
        self.db.refresh(panne)
        return panne

    def changer_statut(self, id_panne: int, nouveau_statut: StatutPanne) -> Optional[Panne]:
        panne = self.get_panne(id_panne)
        if not panne:
            return None
        panne.changer_statut(nouveau_statut)
        self.db.commit()
        self.db.refresh(panne)
        
        if nouveau_statut == StatutPanne.TERMINEE:
            # Logique pour remettre le bien en état "BON" si nécessaire
            pass
        return panne

    def get_pannes_actives(self) -> List[Panne]:
        return self.db.query(Panne).filter(
            Panne.statut.in_([StatutPanne.DECLAREE, StatutPanne.DIAGNOSTIQUEE, StatutPanne.EN_ATTENTE_PIECES, StatutPanne.EN_VALIDATION, StatutPanne.EN_COURS])
        ).order_by(Panne.priorite.desc(), Panne.date_declaration.asc()).all()

    def get_statistiques(self, id_bien: Optional[int] = None) -> dict:
        query = self.db.query(Panne)
        if id_bien:
            query = query.filter(Panne.id_bien == id_bien)
        total = query.count()
        en_cours = query.filter(Panne.statut == StatutPanne.EN_COURS).count()
        terminees = query.filter(Panne.statut == StatutPanne.TERMINEE).count()
        return {
            "total_pannes": total,
            "en_cours": en_cours,
            "terminees": terminees,
            "taux_resolution": round((terminees / total * 100) if total > 0 else 0, 2)
        }