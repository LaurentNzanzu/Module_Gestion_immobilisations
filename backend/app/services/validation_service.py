from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime
from ..models.validation import Validation, OrdreValidation, DecisionValidation
from ..models.besoin import Besoin, StatutBesoin
from ..models.panne import Panne, StatutPanne
from ..models.utilisateur import Utilisateur

class ValidationService:
    def __init__(self, db: Session):
        self.db = db

    def get_besoins_en_attente(self, role: str) -> List[dict]:
        besoins = []
        
        if role == "DG":
            besoins = self.db.query(Besoin).filter(Besoin.statut == StatutBesoin.BROUILLON).all()
        elif role == "COMPTABLE":
            besoins = self.db.query(Besoin).filter(Besoin.statut == StatutBesoin.DG_VALIDE).all()
        elif role == "CAISSE":
            besoins = self.db.query(Besoin).filter(Besoin.statut == StatutBesoin.COMPTABLE_VALIDE).all()
        
        result = []
        for besoin in besoins:
            panne = self.db.query(Panne).filter(Panne.id_panne == besoin.id_panne).first()
            bien = panne.bien if panne else None
            
            result.append({
                "id_besoin": besoin.id_besoin,
                "numero_demande": besoin.numero_demande,
                "montant_total": besoin.montant_total,
                "date_creation": besoin.date_creation,
                "statut": besoin.statut.value,
                "observations": besoin.observations,
                "panne_description": panne.description if panne else None,
                "bien_designation": f"{bien.marque or bien.fabricant} {bien.modele}" if bien else None,
                "nombre_lignes": len(besoin.lignes),
                "validations": [
                    {
                        "ordre": v.ordre_validateur.value,
                        "decision": v.decision.value,
                        "date": v.date_validation,
                        "validateur": v.validateur.nom if v.validateur else None
                    }
                    for v in besoin.validations
                ]
            })
        return result

    def valider_besoin(self, besoin_id: int, id_validateur: int, ordre_validateur: str, decision: str, commentaire: str = None) -> dict:
        besoin = self.db.query(Besoin).filter(Besoin.id_besoin == besoin_id).first()
        if not besoin:
            raise ValueError("Besoin non trouvé")
        
        ordre_enum = OrdreValidation[ordre_validateur] if ordre_validateur in OrdreValidation.__members__ else None
        if not ordre_enum:
            raise ValueError(f"Ordre de validation invalide: {ordre_validateur}")
        
        # Vérification de la permission basée sur le statut actuel
        if not besoin.peut_etre_validee(ordre_validateur):
            raise ValueError(f"Ce besoin n'est pas en attente de validation par {ordre_validateur} (Statut actuel: {besoin.statut.value})")
        
        decision_enum = DecisionValidation[decision] if decision in DecisionValidation.__members__ else None
        if not decision_enum:
            raise ValueError(f"Décision invalide: {decision}")
        
        validation = Validation(
            id_besoin=besoin_id,
            id_validateur=id_validateur,
            ordre_validateur=ordre_enum,
            decision=decision_enum,
            commentaire=commentaire,
            date_validation=datetime.utcnow()
        )
        self.db.add(validation)
        
        if decision_enum == DecisionValidation.REJETE:
            besoin.statut = StatutBesoin.REJETE
            panne = self.db.query(Panne).filter(Panne.id_panne == besoin.id_panne).first()
            if panne:
                panne.statut = StatutPanne.DIAGNOSTIQUEE
        else:
            # Si c'est la dernière étape (Caisse), on passe directement à APPROUVEE
            if ordre_enum == OrdreValidation.CAISSE:
                besoin.statut = StatutBesoin.APPROUVEE
                panne = self.db.query(Panne).filter(Panne.id_panne == besoin.id_panne).first()
                if panne:
                    panne.statut = StatutPanne.EN_COURS
            else:
                # Sinon on passe à l'étape suivante (DG_VALIDE ou COMPTABLE_VALIDE)
                besoin.passer_validation_suivante()
        
        self.db.commit()
        self.db.refresh(besoin)
        
        return {
            "id_besoin": besoin.id_besoin,
            "numero_demande": besoin.numero_demande,
            "statut": besoin.statut.value,
            "montant_total": besoin.montant_total
        }

    def get_workflow_details(self, besoin_id: int) -> dict:
        besoin = self.db.query(Besoin).filter(Besoin.id_besoin == besoin_id).first()
        if not besoin:
            raise ValueError("Besoin non trouvé")
        
        validations = self.db.query(Validation).filter(
            Validation.id_besoin == besoin_id
        ).order_by(Validation.ordre_validateur).all()
        
        workflow = {
            "id_besoin": besoin.id_besoin,
            "numero_demande": besoin.numero_demande,
            "statut_actuel": besoin.statut.value,
            "montant_total": besoin.montant_total,
            "etapes": [
                {
                    "ordre": ordre.value,
                    "statut": "en_attente",
                    "decision": None,
                    "validateur": None,
                    "date": None,
                    "commentaire": None
                }
                for ordre in OrdreValidation
            ],
            "validations_realisees": [
                {
                    "ordre": v.ordre_validateur.value,
                    "decision": v.decision.value,
                    "validateur": v.validateur.nom if v.validateur else None,
                    "date": v.date_validation,
                    "commentaire": v.commentaire
                }
                for v in validations
            ]
        }
        
        for v in validations:
            for etape in workflow["etapes"]:
                if etape["ordre"] == v.ordre_validateur.value:
                    etape["statut"] = "valide" if v.decision == DecisionValidation.APPROUVE else "rejete"
                    etape["decision"] = v.decision.value
                    etape["validateur"] = v.validateur.nom if v.validateur else None
                    etape["date"] = v.date_validation
                    etape["commentaire"] = v.commentaire
                    break
        
        return workflow

    def get_historique_validations(self, besoin_id: int) -> List[dict]:
        validations = self.db.query(Validation).filter(
            Validation.id_besoin == besoin_id
        ).order_by(Validation.date_validation.desc()).all()
        
        return [
            {
                "id_validation": v.id_validation,
                "ordre": v.ordre_validateur.value,
                "decision": v.decision.value,
                "validateur": v.validateur.nom if v.validateur else None,
                "date": v.date_validation,
                "commentaire": v.commentaire
            }
            for v in validations
        ]