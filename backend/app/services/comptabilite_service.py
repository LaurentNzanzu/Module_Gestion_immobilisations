from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from decimal import Decimal, ROUND_HALF_UP
from ..models.ecriture_comptable import EcritureComptable, TypeOperationEnum, StatutEcriture
from ..models.amortissement import Amortissement, StatutAmortissement
from ..models.regles_amortissement import RegleAmortissement
from ..schemas.ecriture_comptable import EcritureCreate



class ComptabiliteService:
    def __init__(self, db: Session):
        self.db = db

    def _round(self, value: float) -> float:
        return float(Decimal(str(value)).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP))

    def get_compte_amortissement_par_categorie(self, categorie: str) -> tuple:
        """Retourne le compte de dotation et le compte d'amortissement selon les règles configurées"""
        regle = self.db.query(RegleAmortissement).filter(
            RegleAmortissement.categorie_bien == categorie,
            RegleAmortissement.est_active == True
        ).first()
        
        if not regle:
            # Comptes par défaut selon SYSCOHADA
            compte_map = {
                "vehicule": ("6812", "2845"),
                "ordinateur": ("6812", "2843"),
                "machine": ("6812", "2841"),
                "mobilier": ("6812", "2848"),
                "autre": ("6812", "2840")
            }
            return compte_map.get(categorie, ("6812", "2840"))
        
        return (regle.compte_dotation, regle.compte_amortissement or self._get_default_compte(categorie))

    def _get_default_compte(self, categorie: str) -> str:
        compte_map = {
            "vehicule": "2845",
            "ordinateur": "2843",
            "machine": "2841",
            "mobilier": "2848"
        }
        return compte_map.get(categorie, "2840")

    def generer_ecriture_dotation(self, amortissement: Amortissement, type_bien: str) -> EcritureComptable:
        """Génère une écriture de dotation avec statut BROUILLON (non validée)"""
        compte_debit, compte_credit = self.get_compte_amortissement_par_categorie(type_bien)
        
        # Calcul détaillé pour l'audit
        details_calcul = {
            "base": amortissement.valeur_origine - amortissement.valeur_residuelle,
            "taux": amortissement.taux_comptable,
            "methode": amortissement.methode.value,
            "prorata_jours": amortissement.jours_prorata if amortissement.methode.value == "LINEAIRE" else None,
            "prorata_mois": getattr(amortissement, 'mois_prorata', None),
            "coefficient": amortissement.coefficient_deg
        }
        
        ecriture = EcritureComptable(
            id_bien=amortissement.id_bien,
            id_amortissement=amortissement.id_amortissement,
            date_ecriture=datetime.utcnow(),
            exercice=amortissement.exercice,
            type_operation=TypeOperationEnum.DOTATION_AMORTISSEMENT,
            statut=StatutEcriture.BROUILLON,  # Non validée par défaut
            libelle=f"Dotation amortissement {amortissement.methode.value} - Exercice {amortissement.exercice}",
            compte_debit=compte_debit,
            compte_credit=compte_credit,
            montant=self._round(amortissement.annuite_comptable),
            montant_original=self._round(amortissement.annuite_comptable),  # Sauvegarde du montant calculé
            details_calcul=str(details_calcul),
            validee=False
        )
        self.db.add(ecriture)
        self.db.commit()
        self.db.refresh(ecriture)
        return ecriture

    def generer_ecriture_depreciation(self, amortissement: Amortissement, montant_depreciation: float, 
                                       date_depreciation: datetime) -> EcritureComptable:
        """Génère une écriture de dépréciation"""
        regle = self.db.query(RegleAmortissement).filter(
            RegleAmortissement.categorie_bien == amortissement.bien.type_bien,
            RegleAmortissement.est_active == True
        ).first()
        
        compte_depreciation = regle.compte_depreciation if regle else "29"
        
        ecriture = EcritureComptable(
            id_bien=amortissement.id_bien,
            id_amortissement=amortissement.id_amortissement,
            date_ecriture=date_depreciation,
            exercice=date_depreciation.year,
            type_operation=TypeOperationEnum.DEPRECIATION,
            statut=StatutEcriture.BROUILLON,
            libelle=f"Dépréciation du bien - Nouvelle valeur: {amortissement.valeur_actualisee}",
            compte_debit="6812",
            compte_credit=compte_depreciation,
            montant=self._round(montant_depreciation),
            montant_original=self._round(montant_depreciation),
            validee=False
        )
        self.db.add(ecriture)
        self.db.commit()
        self.db.refresh(ecriture)
        return ecriture

    def modifier_montant_ecriture(self, id_ecriture: int, nouveau_montant: float, motif: str, id_modificateur: int) -> Optional[EcritureComptable]:
        """Permet au comptable d'ajuster manuellement le montant d'une écriture"""
        ecriture = self.db.query(EcritureComptable).filter(EcritureComptable.id_ecriture == id_ecriture).first()
        if not ecriture or ecriture.validee:
            return None
        
        ecriture.montant_original = ecriture.montant
        ecriture.montant = self._round(nouveau_montant)
        ecriture.motif_modification = motif
        ecriture.id_modificateur = id_modificateur
        ecriture.date_modification = datetime.utcnow()
        
        self.db.commit()
        self.db.refresh(ecriture)
        return ecriture

    def valider_ecriture(self, id_ecriture: int, id_validateur: int) -> Optional[EcritureComptable]:
        """Valide une écriture et l'inscrit définitivement au Grand Livre"""
        ecriture = self.db.query(EcritureComptable).filter(EcritureComptable.id_ecriture == id_ecriture).first()
        if not ecriture or ecriture.validee:
            return None
        
        ecriture.validee = True
        ecriture.statut = StatutEcriture.VALIDEE
        ecriture.date_validation = datetime.utcnow()
        ecriture.id_validateur = id_validateur
        
        # Mettre à jour l'amortissement correspondant
        if ecriture.id_amortissement:
            amort = self.db.query(Amortissement).filter(Amortissement.id_amortissement == ecriture.id_amortissement).first()
            if amort:
                amort.statut = StatutAmortissement.EN_COURS
        
        self.db.commit()
        self.db.refresh(ecriture)
        return ecriture

    def get_ecritures_en_attente(self) -> List[EcritureComptable]:
        """Récupère toutes les écritures non validées (BROUILLON)"""
        return self.db.query(EcritureComptable).filter(
            EcritureComptable.validee == False,
            EcritureComptable.statut == StatutEcriture.BROUILLON
        ).order_by(EcritureComptable.date_ecriture.asc()).all()

    def get_ecritures_du_jour(self, date_jour: datetime = None) -> List[EcritureComptable]:
        """Récupère toutes les écritures du jour (pour impression journal)"""
        if not date_jour:
            date_jour = datetime.utcnow()
        
        debut_jour = datetime(date_jour.year, date_jour.month, date_jour.day)
        fin_jour = datetime(date_jour.year, date_jour.month, date_jour.day, 23, 59, 59)
        
        return self.db.query(EcritureComptable).filter(
            EcritureComptable.date_ecriture.between(debut_jour, fin_jour),
            EcritureComptable.validee == True
        ).order_by(EcritureComptable.date_ecriture.asc()).all()