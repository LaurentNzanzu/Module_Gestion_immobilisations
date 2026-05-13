from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from ..models.ecriture_comptable import EcritureComptable, TypeOperationEnum
from ..models.amortissement import Amortissement
from ..schemas.ecriture_comptable import EcritureCreate

class ComptabiliteService:
    def __init__(self, db: Session):
        self.db = db

    def get_compte_credit_par_type(self, type_bien: str) -> str:
        compte_map = {
            "vehicule": "2845",
            "ordinateur": "2843",
            "machine": "2841"
        }
        return compte_map.get(type_bien, "2840")

    def generer_ecriture_dotation(self, amortissement: Amortissement, type_bien: str) -> EcritureComptable:
        compte_credit = self.get_compte_credit_par_type(type_bien)
        ecriture = EcritureComptable(
            id_bien=amortissement.id_bien,
            id_amortissement=amortissement.id_amortissement,
            date_ecriture=datetime.utcnow(),
            exercice=amortissement.exercice,
            type_operation=TypeOperationEnum.DOTATION_AMORTISSEMENT,
            libelle=f"Dotation amortissement {amortissement.methode.value} - Exercice {amortissement.exercice}",
            compte_debit="6812",
            compte_credit=compte_credit,
            montant=amortissement.annuite_comptable,
            validee=False
        )
        self.db.add(ecriture)
        self.db.commit()
        self.db.refresh(ecriture)
        return ecriture

    def generer_ecriture_cession(self, id_bien: int, prix_cession: float, date_cession: datetime) -> Optional[EcritureComptable]:
        from ..models.bien import Bien
        bien = self.db.query(Bien).filter(Bien.id_bien == id_bien).first()
        if not bien:
            return None

        dernier_amort = self.db.query(Amortissement).filter(Amortissement.id_bien == id_bien).order_by(Amortissement.exercice.desc()).first()
        vnc = float(bien.prix_acquisition) - (dernier_amort.cumul_comptable if dernier_amort else 0)
        plus_value = prix_cession - vnc

        ecriture = EcritureComptable(
            id_bien=id_bien,
            id_amortissement=dernier_amort.id_amortissement if dernier_amort else None,
            date_ecriture=date_cession,
            exercice=date_cession.year,
            type_operation=TypeOperationEnum.CESSION,
            libelle=f"Cession du bien {bien.marque or bien.fabricant} {bien.modele or ''}",
            compte_debit="812" if plus_value < 0 else "82",
            compte_credit="245",
            montant=abs(plus_value),
            validee=False
        )
        self.db.add(ecriture)
        self.db.commit()
        self.db.refresh(ecriture)
        return ecriture

    def valider_ecriture(self, id_ecriture: int, id_validateur: int) -> Optional[EcritureComptable]:
        ecriture = self.db.query(EcritureComptable).filter(EcritureComptable.id_ecriture == id_ecriture).first()
        if not ecriture:
            return None
        ecriture.validee = True
        ecriture.date_validation = datetime.utcnow()
        ecriture.id_validateur = id_validateur
        self.db.commit()
        self.db.refresh(ecriture)
        return ecriture

    def get_non_validees(self) -> List[EcritureComptable]:
        return self.db.query(EcritureComptable).filter(EcritureComptable.validee == False).order_by(EcritureComptable.date_ecriture.asc()).all()