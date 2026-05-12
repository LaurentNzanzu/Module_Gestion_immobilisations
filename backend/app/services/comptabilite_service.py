from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from ..models.ecriture_comptable import EcritureComptable, TypeOperationEnum
from ..models.amortissement import Amortissement
from ..models.bien import Bien
from ..models.utilisateur import Utilisateur
from ..schemas.ecriture_comptable import EcritureCreate

class ComptabiliteService:
    def __init__(self, db: Session):
        self.db = db

    def generer_ecriture_dotation(self, amortissement: Amortissement, type_bien: str) -> EcritureComptable:
        compte_credit_map = {"vehicule": "2845", "ordinateur": "2851", "machine": "2841"}
        compte_credit = compte_credit_map.get(type_bien, "2859")
        
        ecriture = EcritureComptable(
            id_bien=amortissement.id_bien,
            id_amortissement=amortissement.id_amortissement,
            date_ecriture=datetime.utcnow(),
            exercice=amortissement.exercice,
            type_operation=TypeOperationEnum.DOTATION_AMORTISSEMENT,
            libelle=f"Dotation amortissement exercice {amortissement.exercice}",
            compte_debit="6812",
            compte_credit=compte_credit,
            montant=amortissement.annuite_comptable,
            validee=False
        )
        self.db.add(ecriture)
        self.db.commit()
        self.db.refresh(ecriture)
        return ecriture

    def valider_ecriture(self, id_ecriture: int, id_validateur: int) -> Optional[EcritureComptable]:
        ecriture = self.db.query(EcritureComptable).filter(EcritureComptable.id_ecriture == id_ecriture).first()
        if not ecriture: return None
        ecriture.validee = True
        ecriture.id_validateur = id_validateur
        ecriture.date_validation = datetime.utcnow()
        self.db.commit()
        self.db.refresh(ecriture)
        return ecriture

    def get_non_validees(self) -> List[EcritureComptable]:
        return self.db.query(EcritureComptable).filter(EcritureComptable.validee == False).all()