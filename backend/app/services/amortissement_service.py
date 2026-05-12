from sqlalchemy.orm import Session
from typing import List, Optional, Dict
from datetime import datetime
from ..models.amortissement import Amortissement, MethodeAmortissement, StatutAmortissement
from ..models.bien import Bien
from ..models.composant import Composant
from ..schemas.amortissement import AmortissementCreate
from ..models.ecriture_comptable import EcritureComptable

class AmortissementService:
    def __init__(self, db: Session):
        self.db = db

    def calculer_annuite_lineaire(self, base_amortissable: float, duree_ans: int) -> float:
        taux = 100 / duree_ans
        return base_amortissable * (taux / 100)

    def calculer_annuite_degressive(self, vnc: float, duree_restante: int, coefficient: float) -> float:
        taux_lineaire = 100 / duree_restante
        taux_degressif = taux_lineaire * coefficient
        annuite = vnc * (taux_degressif / 100)
        lineaire = vnc / duree_restante
        return max(annuite, lineaire)

    def calculer_annuite_uop(self, base_amortissable: float, unites_conso: int, unites_total: int) -> float:
        return base_amortissable * (unites_conso / unites_total)

    def calculer_annuite_okapi(self, base: float, duree_fournisseur: int, jours_ouvres: int, jours_utilises: int) -> float:
        taux_df = base / duree_fournisseur
        journalier = taux_df / jours_ouvres
        return journalier * jours_utilises

    def get_taux_fiscal(self, type_bien: str) -> float:
        taux_map = {"vehicule": 20.0, "ordinateur": 33.33, "machine": 25.0}
        return taux_map.get(type_bien, 15.0)

    def get_duree_fiscale(self, taux_fiscal: float) -> int:
        return int(100 / taux_fiscal)

    def calculer_ecart(self, comptable: float, fiscal: float) -> float:
        return comptable - fiscal

    def creer_amortissement(self, data: AmortissementCreate, type_bien: str) -> Amortissement:
        bien = self.db.query(Bien).filter(Bien.id_bien == data.id_bien).first()
        if not bien:
            raise ValueError("Bien non trouvé")

        base = data.valeur_origine - data.valeur_residuelle
        
        # ✅ CORRECTION : Syntaxe ternaire correcte
        taux_fiscal = self.get_taux_fiscal(type_bien) if data.duree_vie_fiscale_ans <= 0 else data.duree_vie_fiscale_ans
        duree_fiscale = self.get_duree_fiscale(taux_fiscal) if isinstance(taux_fiscal, float) else data.duree_vie_fiscale_ans
        
        annuite_comptable = 0.0
        if data.methode == MethodeAmortissement.LINEAIRE:
            annuite_comptable = self.calculer_annuite_lineaire(base, data.duree_vie_comptable_ans)
        elif data.methode == MethodeAmortissement.DEGRESSIF:
            annuite_comptable = self.calculer_annuite_degressive(base, data.duree_vie_comptable_ans, data.coefficient_deg or 1.75)
        elif data.methode == MethodeAmortissement.UNITE_PRODUCTION:
            annuite_comptable = self.calculer_annuite_uop(base, data.unites_consommees_exercice or 0, data.unites_totales_prevues or 1)
        elif data.methode == MethodeAmortissement.SPECIFIQUE_OKAPI:
            annuite_comptable = self.calculer_annuite_okapi(base, data.duree_fournisseur or 1, data.jours_ouvres_mois or 26, 312)
        elif data.methode == MethodeAmortissement.COMPOSANTS:
            composants = self.db.query(Composant).filter(Composant.id_bien == data.id_bien).all()
            for comp in composants:
                base_comp = comp.valeur - (comp.valeur * data.valeur_residuelle / data.valeur_origine) if data.valeur_origine > 0 else comp.valeur
                annuite_comptable += self.calculer_annuite_lineaire(base_comp, comp.duree_vie_ans)

        annuite_fiscale = self.calculer_annuite_lineaire(base, duree_fiscale)
        ecart = self.calculer_ecart(annuite_comptable, annuite_fiscale)
        
        # ✅ CORRECTION : Syntaxe ternaire correcte
        taux_comptable = (annuite_comptable / data.valeur_origine * 100) if data.valeur_origine > 0 else 0.0
        
        amortissement = Amortissement(
            **data.model_dump(),
            taux_comptable=taux_comptable,
            taux_fiscal=taux_fiscal if isinstance(taux_fiscal, float) else 15.0,
            annuite_comptable=annuite_comptable,
            annuite_fiscale=annuite_fiscale,
            ecart_a_reintegrer=ecart,
            cumul_comptable=annuite_comptable,
            cumul_fiscal=annuite_fiscale,
            valeur_nette_comptable=data.valeur_origine - annuite_comptable,
            valeur_nette_fiscale=data.valeur_origine - annuite_fiscale
        )
        self.db.add(amortissement)
        self.db.commit()
        self.db.refresh(amortissement)
        return amortissement

    def get_plan_amortissement(self, id_bien: int) -> List[Dict]:
        amort = self.db.query(Amortissement).filter(Amortissement.id_bien == id_bien).first()
        if not amort:
            return []
        
        plan = []
        vnc_c = amort.valeur_nette_comptable or amort.valeur_origine
        vnc_f = amort.valeur_nette_fiscale or amort.valeur_origine
        cumul_c = amort.cumul_comptable or 0
        cumul_f = amort.cumul_fiscal or 0
        
        for i in range(1, amort.duree_vie_comptable_ans + 1):
            plan.append({
                "annee": amort.exercice + i,
                "vnc_debut_c": vnc_c,
                "vnc_debut_f": vnc_f,
                "annuite_c": amort.annuite_comptable,
                "annuite_f": amort.annuite_fiscale,
                "ecart": amort.ecart_a_reintegrer,
                "cumul_c": cumul_c,
                "cumul_f": cumul_f,
                "vnc_fin_c": vnc_c - amort.annuite_comptable,
                "vnc_fin_f": vnc_f - amort.annuite_fiscale
            })
            vnc_c -= amort.annuite_comptable
            vnc_f -= amort.annuite_fiscale
            cumul_c += amort.annuite_comptable
            cumul_f += amort.annuite_fiscale
        return plan