from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime
from ..models.besoin import Besoin, StatutBesoin
from ..models.ligne_besoin import LigneBesoin
from ..models.piece_rechange import PieceRechange
from ..models.panne import Panne, StatutPanne
from ..models.validation import Validation, OrdreValidation, DecisionValidation
from ..schemas.besoin import BesoinCreate, BesoinUpdate

class BesoinService:
    def __init__(self, db: Session):
        self.db = db

    def _generer_numero_demande(self) -> str:
        annee = datetime.utcnow().year
        count = self.db.query(Besoin).filter(Besoin.date_creation >= datetime(annee, 1, 1)).count()
        return f"DEM-{annee}-{count + 1:04d}"

    def create_besoin(self, data: BesoinCreate) -> Besoin:
        panne = self.db.query(Panne).filter(Panne.id_panne == data.id_panne).first()
        if not panne:
            raise ValueError(f"Panne {data.id_panne} non trouvée")
        
        besoin = Besoin(
            id_panne=data.id_panne,
            numero_demande=self._generer_numero_demande(),
            observations=data.observations,
            statut=StatutBesoin.BROUILLON
        )
        self.db.add(besoin)
        self.db.flush()
        
        total = 0
        for ligne_data in data.lignes:
            piece = self.db.query(PieceRechange).filter(PieceRechange.id_piece == ligne_data.id_piece).first()
            if not piece:
                raise ValueError(f"Pièce {ligne_data.id_piece} non trouvée")
            
            ligne = LigneBesoin(
                id_besoin=besoin.id_besoin,
                id_piece=ligne_data.id_piece,
                quantite=ligne_data.quantite,
                prix_unitaire=piece.prix_achat,
                prix_total=ligne_data.quantite * piece.prix_achat
            )
            self.db.add(ligne)
            total += ligne.prix_total
            
        besoin.montant_total = total
        self.db.commit()
        self.db.refresh(besoin)
        
        # Mettre à jour la panne
        panne.statut = StatutPanne.EN_VALIDATION
        panne.cout_total_reparation = total
        self.db.commit()
        
        return besoin

    def get_besoin(self, id_besoin: int) -> Optional[Besoin]:
        return self.db.query(Besoin).filter(Besoin.id_besoin == id_besoin).first()

    def get_besoins_by_panne(self, id_panne: int) -> List[Besoin]:
        return self.db.query(Besoin).filter(Besoin.id_panne == id_panne).order_by(Besoin.date_creation.desc()).all()

    def get_besoins_a_valider(self, role: str) -> List[Besoin]:
        if role == "DG":
            statut_attente = StatutBesoin.BROUILLON
        elif role == "COMPTABLE":
            statut_attente = StatutBesoin.DG_VALIDE
        elif role == "CAISSE":
            statut_attente = StatutBesoin.COMPTABLE_VALIDE
        else:
            return []
        return self.db.query(Besoin).filter(Besoin.statut == statut_attente).all()

    def valider_besoin(self, id_besoin: int, id_validateur: int, ordre: str, decision: str, commentaire: str = None) -> Optional[Besoin]:
        besoin = self.get_besoin(id_besoin)
        if not besoin:
            return None
        
        if not besoin.peut_etre_validee(ordre):
            raise ValueError(f"Ce besoin n'est pas en attente de validation par {ordre}")
        
        validation = Validation(
            id_besoin=id_besoin,
            id_validateur=id_validateur,
            ordre_validateur=ordre,
            decision=decision,
            commentaire=commentaire
        )
        self.db.add(validation)
        
        if decision == "REJETE":
            besoin.statut = StatutBesoin.REJETE
            panne = self.db.query(Panne).filter(Panne.id_panne == besoin.id_panne).first()
            if panne:
                panne.statut = StatutPanne.DIAGNOSTIQUEE
        else:
            if ordre == "CAISSE":
                besoin.statut = StatutBesoin.APPROUVEE
                panne = self.db.query(Panne).filter(Panne.id_panne == besoin.id_panne).first()
                if panne:
                    panne.statut = StatutPanne.EN_COURS
            else:
                besoin.passer_validation_suivante()
        
        self.db.commit()
        self.db.refresh(besoin)
        return besoin

    def update_besoin(self, id_besoin: int, data: BesoinUpdate) -> Optional[Besoin]:
        besoin = self.get_besoin(id_besoin)
        if not besoin:
            return None
        update_data = data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(besoin, field, value)
        self.db.commit()
        self.db.refresh(besoin)
        return besoin