from sqlalchemy.orm import Session
from typing import List, Optional, Dict
from datetime import datetime
from ..models.amortissement import Amortissement, MethodeAmortissement, StatutAmortissement
from ..models.bien import Bien
from ..models.composant import Composant
from ..schemas.amortissement import AmortissementCreate, PlanAmortissementRow
#from ..services.comptabilite_service import ComptabiliteService
from sqlalchemy import func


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
        if unites_total == 0:
            return 0.0
        return base_amortissable * (unites_conso / unites_total)

    def calculer_annuite_okapi(self, base: float, duree_fournisseur: int, jours_ouvres: int, jours_utilises: int) -> float:
        if duree_fournisseur == 0:
            return 0.0
        taux_df = base / duree_fournisseur
        journalier = taux_df / jours_ouvres
        return journalier * jours_utilises

    def calculer_amortissement_composants(self, id_bien: int, exercice: int, base_fiscale: float = None) -> Dict:
        composants = self.db.query(Composant).filter(Composant.id_bien == id_bien).all()
        if not composants:
            return {"composants": [], "annuite_totale_comptable": 0.0, "annuite_fiscale_globale": 0.0}

        annuite_totale = 0.0
        details = []
        for comp in composants:
            base_comp = comp.valeur
            annuite_comp = self.calculer_annuite_lineaire(base_comp, comp.duree_vie_ans)
            annuite_totale += annuite_comp
            details.append({
                "id": comp.id_composant,
                "designation": comp.designation,
                "valeur": comp.valeur,
                "duree_vie": comp.duree_vie_ans,
                "annuite": annuite_comp
            })

        annuite_fiscale = self.calculer_annuite_lineaire(base_fiscale or self.get_base_fiscale(id_bien), 4) if base_fiscale else 0.0

        return {
            "composants": details,
            "annuite_totale_comptable": annuite_totale,
            "annuite_fiscale_globale": annuite_fiscale
        }

    def get_base_fiscale(self, id_bien: int) -> float:
        bien = self.db.query(Bien).filter(Bien.id_bien == id_bien).first()
        if bien:
            return float(bien.prix_acquisition) if bien.prix_acquisition else 0.0
        return 0.0

    def get_taux_fiscal(self, type_bien: str) -> float:
        taux_map = {"vehicule": 20.0, "ordinateur": 33.33, "machine": 25.0}
        return taux_map.get(type_bien, 15.0)

    def get_duree_fiscale(self, type_bien: str) -> int:
        taux = self.get_taux_fiscal(type_bien)
        return int(100 / taux) if taux > 0 else 5

    def calculer_ecart(self, comptable: float, fiscal: float) -> float:
        return comptable - fiscal

    def calculer_plan_complet(self, amort: Amortissement) -> List[PlanAmortissementRow]:
        plan = []
        vnc_c = amort.valeur_origine
        vnc_f = amort.valeur_origine
        cumul_c = 0.0
        cumul_f = 0.0
        base = amort.valeur_origine - amort.valeur_residuelle

        if amort.methode == MethodeAmortissement.LINEAIRE:
            taux_c = amort.taux_comptable
            taux_f = amort.taux_fiscal
            for i in range(1, amort.duree_vie_comptable_ans + 1):
                annuite_c = vnc_c * (taux_c / 100) if i == 1 else base * (taux_c / 100)
                annuite_f = self.calculer_annuite_lineaire(base, amort.duree_vie_fiscale_ans)
                if i == 1:
                    annuite_c = base * (taux_c / 100)
                plan.append(self._create_plan_row(i, amort, vnc_c, vnc_f, annuite_c, annuite_f))
                vnc_c -= annuite_c
                vnc_f -= annuite_f
                cumul_c += annuite_c
                cumul_f += annuite_f

        elif amort.methode == MethodeAmortissement.DEGRESSIF:
            coeff = amort.coefficient_deg or 1.75
            taux_c = amort.taux_comptable
            taux_f = amort.taux_fiscal
            for i in range(1, amort.duree_vie_comptable_ans + 1):
                if i == 1:
                    annuite_c = base * (taux_c / 100)
                else:
                    annuite_c = self.calculer_annuite_degressive(vnc_c, amort.duree_vie_comptable_ans - i + 1, coeff)
                annuite_f = self.calculer_annuite_lineaire(base, amort.duree_vie_fiscale_ans)
                plan.append(self._create_plan_row(i, amort, vnc_c, vnc_f, annuite_c, annuite_f))
                vnc_c -= annuite_c
                vnc_f -= annuite_f
                cumul_c += annuite_c
                cumul_f += annuite_f

        elif amort.methode == MethodeAmortissement.UNITE_PRODUCTION:
            total_prevue = amort.production_totale_prevue or 1
            for i in range(1, amort.duree_vie_comptable_ans + 1):
                conso = amort.production_reelle_exercice if i == 1 else 0
                annuite_c = self.calculer_annuite_uop(base, conso, total_prevue)
                annuite_f = self.calculer_annuite_lineaire(base, amort.duree_vie_fiscale_ans)
                plan.append(self._create_plan_row(i, amort, vnc_c, vnc_f, annuite_c, annuite_f))
                vnc_c -= annuite_c
                vnc_f -= annuite_f
                cumul_c += annuite_c
                cumul_f += annuite_f

        elif amort.methode == MethodeAmortissement.SPECIFIQUE_OKAPI:
            for i in range(1, amort.duree_vie_comptable_ans + 1):
                annuite_c = self.calculer_annuite_okapi(base, amort.duree_fournisseur or 1, amort.jours_ouvres_mois or 26, amort.jours_utilisation_annee or 260)
                annuite_f = self.calculer_annuite_lineaire(base, amort.duree_vie_fiscale_ans)
                plan.append(self._create_plan_row(i, amort, vnc_c, vnc_f, annuite_c, annuite_f))
                vnc_c -= annuite_c
                vnc_f -= annuite_f
                cumul_c += annuite_c
                cumul_f += annuite_f

        elif amort.methode == MethodeAmortissement.COMPOSANTS:
            result = self.calculer_amortissement_composants(amort.id_bien, amort.exercice, base)
            annuite_c = result["annuite_totale_comptable"]
            annuite_f = result["annuite_fiscale_globale"]
            for i in range(1, amort.duree_vie_comptable_ans + 1):
                plan.append(self._create_plan_row(i, amort, vnc_c, vnc_f, annuite_c, annuite_f))
                vnc_c -= annuite_c
                vnc_f -= annuite_f
                cumul_c += annuite_c
                cumul_f += annuite_f

        return plan

    def _create_plan_row(self, annee: int, amort: Amortissement, vnc_c: float, vnc_f: float, annuite_c: float, annuite_f: float) -> PlanAmortissementRow:
        ecart = self.calculer_ecart(annuite_c, annuite_f)
        cumul_c = amort.cumul_comptable + annuite_c
        cumul_f = amort.cumul_fiscal + annuite_f
        return PlanAmortissementRow(
            annee=amort.exercice + annee,
            vnc_debut_c=vnc_c,
            vnc_debut_f=vnc_f,
            annuite_c=annuite_c,
            annuite_f=annuite_f,
            ecart=ecart,
            cumul_c=cumul_c,
            cumul_f=cumul_f,
            vnc_fin_c=vnc_c - annuite_c,
            vnc_fin_f=vnc_f - annuite_f
        )

    def creer_amortissement(self, data: AmortissementCreate, type_bien: str) -> Amortissement:
        bien = self.db.query(Bien).filter(Bien.id_bien == data.id_bien).first()
        if not bien:
            raise ValueError("Bien non trouvé")

        base = data.valeur_origine - data.valeur_residuelle
        taux_fiscal = self.get_taux_fiscal(type_bien)
        duree_fiscale = self.get_duree_fiscale(type_bien)

        annuite_comptable = 0.0
        taux_comptable = 0.0 
        if data.methode == MethodeAmortissement.LINEAIRE:
            annuite_comptable = self.calculer_annuite_lineaire(base, data.duree_vie_comptable_ans)
            taux_comptable = 100 / data.duree_vie_comptable_ans
        elif data.methode == MethodeAmortissement.DEGRESSIF:
            coeff = data.coefficient_deg or 1.75
            annuite_comptable = self.calculer_annuite_degressive(base, data.duree_vie_comptable_ans, coeff)
            taux_comptable = (100 / data.duree_vie_comptable_ans) * coeff
        elif data.methode == MethodeAmortissement.UNITE_PRODUCTION:
            annuite_comptable = self.calculer_annuite_uop(base, data.unites_consommees_exercice or 0, data.unites_totales_prevues or 1)
            taux_comptable = (annuite_comptable / data.valeur_origine) * 100 if data.valeur_origine > 0 else 0
        elif data.methode == MethodeAmortissement.SPECIFIQUE_OKAPI:
            annuite_comptable = self.calculer_annuite_okapi(base, data.duree_fournisseur or 1, data.jours_ouvres_mois or 26, data.jours_utilisation_annee or 260)
            taux_comptable = (annuite_comptable / data.valeur_origine) * 100 if data.valeur_origine > 0 else 0
        elif data.methode == MethodeAmortissement.COMPOSANTS:
            result = self.calculer_amortissement_composants(data.id_bien, data.exercice, base)
            annuite_comptable = result["annuite_totale_comptable"]
            taux_comptable = (annuite_comptable / data.valeur_origine) * 100 if data.valeur_origine > 0 else 0

        annuite_fiscale = self.calculer_annuite_lineaire(base, duree_fiscale)
        ecart = self.calculer_ecart(annuite_comptable, annuite_fiscale)

        amortissement = Amortissement(
            id_bien=data.id_bien,
            exercice=data.exercice,
            methode=data.methode,
            valeur_origine=data.valeur_origine,
            valeur_residuelle=data.valeur_residuelle,
            duree_vie_comptable_ans=data.duree_vie_comptable_ans,
            duree_vie_fiscale_ans=duree_fiscale,
            taux_comptable=taux_comptable,
            taux_fiscal=taux_fiscal,
            coefficient_deg=data.coefficient_deg,
            unites_totales_prevues=data.unites_totales_prevues,
            unites_consommees_exercice=data.unites_consommees_exercice,
            production_totale_prevue=data.production_totale_prevue,
            production_reelle_exercice=data.production_reelle_exercice,
            duree_fournisseur=data.duree_fournisseur,
            jours_ouvres_mois=data.jours_ouvres_mois,
            jours_utilisation_annee=data.jours_utilisation_annee,
            annuite_comptable=annuite_comptable,
            annuite_fiscale=annuite_fiscale,
            ecart_a_reintegrer=ecart,
            cumul_comptable=annuite_comptable,
            cumul_fiscal=annuite_fiscale,
            valeur_nette_comptable=data.valeur_origine - annuite_comptable,
            valeur_nette_fiscale=data.valeur_origine - annuite_fiscale,
            date_debut=data.date_debut,
            statut=StatutAmortissement.EN_COURS
        )
        self.db.add(amortissement)
        self.db.commit()
        self.db.refresh(amortissement)
        return amortissement

    def get_historique_par_bien(self, id_bien: int) -> List[Amortissement]:
        return self.db.query(Amortissement).filter(Amortissement.id_bien == id_bien).order_by(Amortissement.exercice.desc()).all()

    def get_plan_amortissement(self, id_bien: int) -> List[PlanAmortissementRow]:
        amort = self.db.query(Amortissement).filter(Amortissement.id_bien == id_bien).order_by(Amortissement.exercice.desc()).first()
        if not amort:
            return []
        return self.calculer_plan_complet(amort)

    def get_statistiques(self, annee: int = None) -> Dict:
        query = self.db.query(Amortissement)
        if annee:
            query = query.filter(Amortissement.exercice == annee)

        total_amortissements_comptables = query.with_entities(func.sum(Amortissement.annuite_comptable)).scalar() or 0
        total_amortissements_fiscaux = query.with_entities(func.sum(Amortissement.annuite_fiscale)).scalar() or 0
        total_ecarts = query.with_entities(func.sum(Amortissement.ecart_a_reintegrer)).scalar() or 0
        economie_impot = total_amortissements_fiscaux * 0.30

        alertes_fin_vie = self.db.query(Amortissement).filter(
            Amortissement.valeur_nette_comptable <= Amortissement.valeur_origine * 0.10,
            Amortissement.statut == StatutAmortissement.EN_COURS
        ).count()

        return {
            "total_amortissements_comptables": total_amortissements_comptables,
            "total_amortissements_fiscaux": total_amortissements_fiscaux,
            "total_ecarts_a_reintegrer": total_ecarts,
            "economie_impot_annuelle": economie_impot,
            "details_par_categorie": {},
            "details_par_methode": {},
            "alertes_fin_vie": alertes_fin_vie
        }

    def get_ecarts_fiscaux(self, annee: int) -> List[Dict]:
        amortissements = self.db.query(Amortissement).filter(Amortissement.exercice == annee).all()
        return [
            {
                "id_bien": a.id_bien,
                "designation": a.bien.marque if hasattr(a.bien, 'marque') else f"Bien {a.id_bien}",
                "annuite_comptable": a.annuite_comptable,
                "annuite_fiscale": a.annuite_fiscale,
                "ecart_a_reintegrer": a.ecart_a_reintegrer
            }
            for a in amortissements
        ]