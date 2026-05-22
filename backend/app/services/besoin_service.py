from sqlalchemy.orm import Session, joinedload
from typing import Optional, List
from datetime import datetime

# Imports existants
from ..models.besoin import Besoin, StatutBesoin
from ..models.ligne_besoin import LigneBesoin
from ..models.piece_rechange import PieceRechange
from ..models.panne import Panne, StatutPanne
from ..schemas.besoin import BesoinCreate, BesoinUpdate

# ✅ NOUVEAU : Imports pour les notifications
from ..services.notification_service import NotificationService
from ..models.notification import TypeNotificationEnum
from ..models.utilisateur import Utilisateur
from ..models.role import Role

class BesoinService:
    def __init__(self, db: Session):
        self.db = db

    def _generer_numero_demande(self) -> str:
        """Génère un numéro unique pour la demande"""
        annee = datetime.utcnow().year
        count = self.db.query(Besoin).filter(Besoin.date_creation >= datetime(annee, 1, 1)).count()
        return f"DEM-{annee}-{count + 1:04d}"

    def create_besoin(self, data: BesoinCreate) -> Besoin:
        """Crée un besoin à partir d'une panne"""
        # Vérifier que la panne existe
        panne = self.db.query(Panne).filter(Panne.id_panne == data.id_panne).first()
        if not panne:
            raise ValueError(f"Panne {data.id_panne} non trouvée")
        
        # Créer le besoin
        besoin = Besoin(
            id_panne=data.id_panne,
            numero_demande=self._generer_numero_demande(),
            observations=data.observations,
            statut=StatutBesoin.BROUILLON
        )
        self.db.add(besoin)
        self.db.flush()
        
        # Ajouter les lignes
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
        
        # ✅ NOUVEAU : Charger les relations pour la réponse
        besoin = self.db.query(Besoin).options(
            joinedload(Besoin.lignes).joinedload(LigneBesoin.piece)
        ).filter(Besoin.id_besoin == besoin.id_besoin).first()
        
        # Mettre à jour le statut de la panne
        panne.statut = StatutPanne.EN_VALIDATION
        panne.cout_total_reparation = total
        self.db.commit()

        # ✅ NOTIFICATION : Alerter le DG qu'un besoin est soumis
        try:
            # Récupérer l'utilisateur avec le rôle DG
            dg_user = self.db.query(Utilisateur).join(Role).filter(Role.nom == "DG").first()
            if dg_user:
                NotificationService(self.db).envoyer_notification(
                    id_destinataire=dg_user.id,
                    type_notif=TypeNotificationEnum.BESOIN_CREE,
                    titre="Nouvelle demande de besoin",
                    contenu=f"Le technicien a soumis la demande {besoin.numero_demande}.",
                    lien=f"/validations/{besoin.id_besoin}"
                )
        except Exception as e:
            # Ne pas bloquer la création si l'email/notification échoue
            print(f"Erreur envoi notification DG: {e}")

        return besoin

    def get_besoin(self, id_besoin: int) -> Optional[Besoin]:
        """Récupère un besoin par son ID avec ses lignes et pièces"""
        return self.db.query(Besoin).options(
            joinedload(Besoin.lignes).joinedload(LigneBesoin.piece)
        ).filter(Besoin.id_besoin == id_besoin).first()

    def get_besoins_by_panne(self, id_panne: int) -> List[Besoin]:
        """Récupère tous les besoins d'une panne"""
        return self.db.query(Besoin).options(
            joinedload(Besoin.lignes).joinedload(LigneBesoin.piece)
        ).filter(Besoin.id_panne == id_panne).order_by(Besoin.date_creation.desc()).all()

    def get_besoins_a_valider(self, role: str) -> List[Besoin]:
        """Récupère les besoins en attente de validation pour un rôle donné"""
        if role == "DG":
            statut_attente = StatutBesoin.BROUILLON
        elif role == "COMPTABLE":
            statut_attente = StatutBesoin.DG_VALIDE
        elif role == "CAISSE":
            statut_attente = StatutBesoin.COMPTABLE_VALIDE
        else:
            return []
        
        return self.db.query(Besoin).options(
            joinedload(Besoin.lignes).joinedload(LigneBesoin.piece)
        ).filter(Besoin.statut == statut_attente).all()

    def valider_besoin(self, id_besoin: int, id_validateur: int, ordre: str, decision: str, commentaire: str = None) -> Optional[Besoin]:
        """Valide ou rejette un besoin"""
        besoin = self.get_besoin(id_besoin)
        if not besoin:
            return None
        
        # Vérifier que l'ordre de validation est correct
        if not besoin.peut_etre_validee(ordre):
            raise ValueError(f"Ce besoin n'est pas en attente de validation par {ordre}")
        
        # Créer l'enregistrement de validation
        from ..models.validation import Validation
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
            # Mettre à jour la panne
            panne = self.db.query(Panne).filter(Panne.id_panne == besoin.id_panne).first()
            if panne:
                panne.statut = StatutPanne.DIAGNOSTIQUEE
        else:
            # Si c'est la dernière validation (Caisse), approuver
            if ordre == "CAISSE":
                besoin.statut = StatutBesoin.APPROUVEE
                # Mettre à jour la panne
                panne = self.db.query(Panne).filter(Panne.id_panne == besoin.id_panne).first()
                if panne:
                    panne.statut = StatutPanne.EN_COURS
            else:
                besoin.passer_validation_suivante()
        
        self.db.commit()
        
        # ✅ Recharger le besoin avec ses relations pour la réponse
        besoin = self.db.query(Besoin).options(
            joinedload(Besoin.lignes).joinedload(LigneBesoin.piece)
        ).filter(Besoin.id_besoin == id_besoin).first()
        
        return besoin

    def update_besoin(self, id_besoin: int, data: BesoinUpdate) -> Optional[Besoin]:
        """Met à jour un besoin"""
        besoin = self.get_besoin(id_besoin)
        if not besoin:
            return None
        
        update_data = data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            if hasattr(besoin, field):
                setattr(besoin, field, value)
        
        self.db.commit()
        
        # ✅ Recharger avec les relations
        besoin = self.db.query(Besoin).options(
            joinedload(Besoin.lignes).joinedload(LigneBesoin.piece)
        ).filter(Besoin.id_besoin == id_besoin).first()
        
        return besoin