from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Tuple
from datetime import datetime, date
from decimal import Decimal, ROUND_HALF_UP
from ..models.amortissement import Amortissement, MethodeAmortissement, StatutAmortissement
from ..models.regles_amortissement import RegleAmortissement
from ..models.bien import Bien
from ..models.composant import Composant
from ..schemas.amortissement import AmortissementCreate, PlanAmortissementRow
from sqlalchemy import func


class AmortissementService:
    def __init__(self, db: Session):
        self.db = db
        self.JOURS_ANNEE = 360  # SYSCOHADA: année de 360 jours
        self.JOURS_MOIS = 30    # SYSCOHADA: mois de 30 jours

    def _to_decimal(self, value: float, precision: int = 2) -> Decimal:
        """Convertit un float en Decimal avec arrondi à 2 décimales"""
        return Decimal(str(value)).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)

    def _calculer_jours_prorata_rdc(self, date_debut: datetime, exercice: int) -> int:
        """
        Calcule le nombre de jours selon la règle RDC (base 360 jours)
        Chaque mois = 30 jours, année = 360 jours
        """
        debut_annee = datetime(exercice, 1, 1)
        fin_annee = datetime(exercice, 12, 31)
        
        # Si le bien est mis en service après le début de l'année
        if date_debut > debut_annee:
            # Calcul en jours "comptables" (chaque mois = 30 jours)
            mois_restants = (12 - date_debut.month) + 1
            jours_restants_mois = (self.JOURS_MOIS - date_debut.day + 1) if date_debut.day <= self.JOURS_MOIS else 0
            jours = jours_restants_mois + (mois_restants - 1) * self.JOURS_MOIS
            return min(jours, self.JOURS_ANNEE)
        
        # Si le bien a été mis en service avant le début de l'année
        return self.JOURS_ANNEE

    def _calculer_mois_prorata_rdc(self, date_debut: datetime, exercice: int) -> int:
        """
        Calcule le nombre de mois selon la règle RDC pour le dégressif
        Tout mois entamé compte pour 1 mois complet
        Début du calcul = 1er jour du mois d'acquisition
        """
        # Premier jour du mois d'acquisition
        debut_mois = date(date_debut.year, date_debut.month, 1)
        
        if debut_mois.year < exercice:
            return 12
        elif debut_mois.year > exercice:
            return 0
        else:
            # Même année : du mois d'acquisition à décembre
            return 12 - debut_mois.month + 1

    def get_regle_par_categorie(self, categorie: str) -> Optional[RegleAmortissement]:
        """Récupère la règle d'amortissement pour une catégorie de bien"""
        regle = self.db.query(RegleAmortissement).filter(
            RegleAmortissement.categorie_bien == categorie,
            RegleAmortissement.est_active == True
        ).first()
        
        if not regle:
            # Règle par défaut si non trouvée
            regle = RegleAmortissement(
                categorie_bien=categorie,
                duree_vie_ans=5,
                taux_fiscal=20.0,
                coeff_deg_3_4_ans=1.5,
                coeff_deg_5_6_ans=2.0,
                coeff_deg_7_plus_ans=2.5,
                compte_dotation="6812",
                base_jours_annee=360,
                prorata_debut_mois=True
            )
        return regle

    def get_coefficient_degressif(self, duree_ans: int, regle: RegleAmortissement) -> float:
        """Retourne le coefficient dégressif selon la durée"""
        if duree_ans <= 4:
            return regle.coeff_deg_3_4_ans
        elif duree_ans <= 6:
            return regle.coeff_deg_5_6_ans
        else:
            return regle.coeff_deg_7_plus_ans

    def calculer_annuite_lineaire_rdc(self, base_amortissable: float, taux: float, date_debut: datetime, exercice: int) -> float:
        """
        Amortissement linéaire selon normes RDC
        Formule: Base × Taux × (Jours d'utilisation / 360)
        """
        base_dec = self._to_decimal(base_amortissable)
        taux_dec = self._to_decimal(taux / 100)
        jours = self._calculer_jours_prorata_rdc(date_debut, exercice)
        
        annuite = base_dec * taux_dec * Decimal(jours) / Decimal(self.JOURS_ANNEE)
        return float(annuite)

    def calculer_annuite_degressive_rdc(self, vnc: float, duree_restante: int, coefficient: float, 
                                         date_debut: datetime, exercice: int, annee_numero: int) -> float:
        """
        Amortissement dégressif selon normes RDC
        Formule: VNC × (Taux linéaire × Coefficient) × (Mois restants / 12)
        Prorata uniquement la première année
        """
        vnc_dec = self._to_decimal(vnc)
        taux_lineaire = Decimal(100 / duree_restante) / Decimal(100)
        taux_degressif = taux_lineaire * Decimal(coefficient)
        
        if annee_numero == 1:
            # Première année : prorata en mois complets
            mois = self._calculer_mois_prorata_rdc(date_debut, exercice)
            annuite = vnc_dec * taux_degressif * Decimal(mois) / Decimal(12)
        else:
            # Années suivantes : annuité complète
            annuite = vnc_dec * taux_degressif
            # Comparaison avec linéaire résiduel
            lineaire_residuel = vnc_dec / Decimal(duree_restante)
            annuite = max(annuite, lineaire_residuel)
        
        return float(annuite)

    def calculer_annuite_uop(self, base_amortissable: float, unites_conso: int, unites_total: int) -> float:
        """Amortissement par unités de production"""
        if unites_total == 0:
            return 0.0
        base_dec = self._to_decimal(base_amortissable)
        annuite = base_dec * Decimal(unites_conso) / Decimal(unites_total)
        return float(annuite)

    def calculer_annuite_okapi(self, base: float, duree_fournisseur: int, jours_ouvres: int, jours_utilises: int) -> float:
        """Méthode spécifique OKAPI"""
        if duree_fournisseur == 0:
            return 0.0
        base_dec = self._to_decimal(base)
        taux_df = base_dec / Decimal(duree_fournisseur)
        journalier = taux_df / Decimal(jours_ouvres)
        annuite = journalier * Decimal(jours_utilises)
        return float(annuite)

    def calculer_amortissement_composants(self, id_bien: int, exercice: int, base_fiscale: float = None) -> Dict:
        """Calcul amortissement par composants (OHADA)"""
        composants = self.db.query(Composant).filter(Composant.id_bien == id_bien).all()
        if not composants:
            return {"composants": [], "annuite_totale_comptable": 0.0, "annuite_fiscale_globale": 0.0}

        annuite_totale = 0.0
        details = []
        for comp in composants:
            base_comp = comp.valeur
            annuite_comp = self.calculer_annuite_lineaire_rdc(
                base_comp, 
                100 / comp.duree_vie_ans,
                comp.date_acquisition or datetime.now(),
                exercice
            )
            annuite_totale += annuite_comp
            details.append({
                "id": comp.id_composant,
                "designation": comp.designation,
                "valeur": comp.valeur,
                "duree_vie": comp.duree_vie_ans,
                "annuite": annuite_comp
            })

        annuite_fiscale = self.calculer_annuite_lineaire_rdc(
            base_fiscale or self.get_base_fiscale(id_bien),
            self.get_taux_fiscal_from_regle(self.get_categorie_bien(id_bien)),
            datetime.now(),
            exercice
        ) if base_fiscale else 0.0

        return {
            "composants": details,
            "annuite_totale_comptable": annuite_totale,
            "annuite_fiscale_globale": annuite_fiscale
        }

    def get_categorie_bien(self, id_bien: int) -> str:
        """Retourne la catégorie d'un bien"""
        bien = self.db.query(Bien).filter(Bien.id_bien == id_bien).first()
        if bien:
            return bien.type_bien or "autre"
        return "autre"

    def get_base_fiscale(self, id_bien: int) -> float:
        bien = self.db.query(Bien).filter(Bien.id_bien == id_bien).first()
        if bien:
            return float(bien.prix_acquisition) if bien.prix_acquisition else 0.0
        return 0.0

    def get_taux_fiscal_from_regle(self, categorie: str) -> float:
        """Récupère le taux fiscal depuis les règles configurables"""
        regle = self.get_regle_par_categorie(categorie)
        return regle.taux_fiscal if regle else 20.0

    def get_duree_fiscale_from_regle(self, categorie: str) -> int:
        """Récupère la durée fiscale depuis les règles configurables"""
        regle = self.get_regle_par_categorie(categorie)
        return regle.duree_vie_ans if regle else 5

    def calculer_ecart(self, comptable: float, fiscal: float) -> float:
        return round(comptable - fiscal, 2)

    def appliquer_depreciation(self, amortissement: Amortissement, nouvelle_valeur: float, date_depreciation: datetime) -> Amortissement:
        """
        Applique une dépréciation sur le bien
        Génère une écriture de dépréciation et recalcule la VNC
        """
        ancienne_vnc = amortissement.valeur_nette_comptable
        montant_depreciation = ancienne_vnc - nouvelle_valeur
        
        if montant_depreciation <= 0:
            return amortissement
        
        amortissement.valeur_actualisee = nouvelle_valeur
        amortissement.date_depreciation = date_depreciation
        amortissement.montant_depreciation = montant_depreciation
        amortissement.valeur_nette_comptable = nouvelle_valeur
        
        self.db.commit()
        self.db.refresh(amortissement)
        return amortissement

    def calculer_plan_complet(self, amort: Amortissement) -> List[PlanAmortissementRow]:
        """Calcule le plan d'amortissement complet avec VNC et cumuls"""
        plan = []
        vnc_c = amort.valeur_origine
        vnc_f = amort.valeur_origine
        cumul_c = 0.0
        cumul_f = 0.0
        base = amort.valeur_origine - amort.valeur_residuelle
        
        # Tenir compte d'une éventuelle dépréciation
        if amort.valeur_actualisee and amort.date_depreciation:
            vnc_c = amort.valeur_actualisee
            base = amort.valeur_actualisee - amort.valeur_residuelle

        regle = self.get_regle_par_categorie(self.get_categorie_bien(amort.id_bien))

        for i in range(1, amort.duree_vie_comptable_ans + 1):
            if amort.methode == MethodeAmortissement.LINEAIRE:
                annuite_c = self.calculer_annuite_lineaire_rdc(
                    base, amort.taux_comptable, amort.date_debut, amort.exercice + i - 1
                )
                if i > 1:
                    # À partir de la 2ème année, annuité complète
                    annuite_c = self.calculer_annuite_lineaire_rdc(
                        base, amort.taux_comptable, datetime(amort.exercice + i - 1, 1, 1), amort.exercice + i - 1
                    )
                    
            elif amort.methode == MethodeAmortissement.DEGRESSIF:
                coeff = self.get_coefficient_degressif(amort.duree_vie_comptable_ans, regle)
                annuite_c = self.calculer_annuite_degressive_rdc(
                    vnc_c, amort.duree_vie_comptable_ans - i + 1, coeff, amort.date_debut, amort.exercice, i
                )
                
            elif amort.methode == MethodeAmortissement.UNITE_PRODUCTION:
                total_prevue = amort.production_totale_prevue or 1
                conso = amort.production_reelle_exercice if i == 1 else 0
                annuite_c = self.calculer_annuite_uop(base, conso, total_prevue)
                
            elif amort.methode == MethodeAmortissement.SPECIFIQUE_OKAPI:
                annuite_c = self.calculer_annuite_okapi(
                    base, amort.duree_fournisseur or 1, 
                    amort.jours_ouvres_mois or 26, amort.jours_utilisation_annee or 260
                )
                
            elif amort.methode == MethodeAmortissement.COMPOSANTS:
                result = self.calculer_amortissement_composants(amort.id_bien, amort.exercice, base)
                annuite_c = result["annuite_totale_comptable"]

            # Ne pas dépasser la VNC
            annuite_c = min(annuite_c, vnc_c)
            
            # Annuité fiscale (toujours linéaire selon règles RDC)
            annuite_f = self.calculer_annuite_lineaire_rdc(
                base, amort.taux_fiscal, amort.date_debut, amort.exercice + i - 1
            )
            annuite_f = min(annuite_f, vnc_f)
            
            plan.append(self._create_plan_row(
                amort.exercice + i - 1, amort, vnc_c, vnc_f, annuite_c, annuite_f, cumul_c, cumul_f
            ))
            
            vnc_c -= annuite_c
            vnc_f -= annuite_f
            cumul_c += annuite_c
            cumul_f += annuite_f

        return plan

    def _create_plan_row(self, annee: int, amort: Amortissement, vnc_c: float, vnc_f: float, 
                          annuite_c: float, annuite_f: float, cumul_c: float, cumul_f: float) -> PlanAmortissementRow:
        ecart = self.calculer_ecart(annuite_c, annuite_f)
        return PlanAmortissementRow(
            annee=annee,
            vnc_debut_c=round(vnc_c, 2),
            vnc_debut_f=round(vnc_f, 2),
            annuite_c=round(annuite_c, 2),
            annuite_f=round(annuite_f, 2),
            ecart=round(ecart, 2),
            cumul_c=round(cumul_c + annuite_c, 2),
            cumul_f=round(cumul_f + annuite_f, 2),
            vnc_fin_c=round(vnc_c - annuite_c, 2),
            vnc_fin_f=round(vnc_f - annuite_f, 2)
        )

    def creer_amortissement(self, data: AmortissementCreate, type_bien: str) -> Amortissement:
        """Crée un nouvel amortissement avec les règles RDC"""
        bien = self.db.query(Bien).filter(Bien.id_bien == data.id_bien).first()
        if not bien:
            raise ValueError("Bien non trouvé")

        base = data.valeur_origine - data.valeur_residuelle
        regle = self.get_regle_par_categorie(type_bien)
        
        taux_fiscal = regle.taux_fiscal if regle else self.get_taux_fiscal_from_regle(type_bien)
        duree_fiscale = regle.duree_vie_ans if regle else self.get_duree_fiscale_from_regle(type_bien)

        annuite_comptable = 0.0
        taux_comptable = 0.0
        
        if data.methode == MethodeAmortissement.LINEAIRE:
            taux_comptable = 100 / data.duree_vie_comptable_ans
            annuite_comptable = self.calculer_annuite_lineaire_rdc(
                base, taux_comptable, data.date_debut, data.exercice
            )
            
        elif data.methode == MethodeAmortissement.DEGRESSIF:
            coeff = data.coefficient_deg or self.get_coefficient_degressif(data.duree_vie_comptable_ans, regle)
            taux_comptable = (100 / data.duree_vie_comptable_ans) * coeff
            annuite_comptable = self.calculer_annuite_degressive_rdc(
                base, data.duree_vie_comptable_ans, coeff, data.date_debut, data.exercice, 1
            )
            
        elif data.methode == MethodeAmortissement.UNITE_PRODUCTION:
            annuite_comptable = self.calculer_annuite_uop(
                base, data.unites_consommees_exercice or 0, data.unites_totales_prevues or 1
            )
            taux_comptable = (annuite_comptable / data.valeur_origine) * 100 if data.valeur_origine > 0 else 0
            
        elif data.methode == MethodeAmortissement.SPECIFIQUE_OKAPI:
            annuite_comptable = self.calculer_annuite_okapi(
                base, data.duree_fournisseur or 1, data.jours_ouvres_mois or 26, data.jours_utilisation_annee or 260
            )
            taux_comptable = (annuite_comptable / data.valeur_origine) * 100 if data.valeur_origine > 0 else 0
            
        elif data.methode == MethodeAmortissement.COMPOSANTS:
            result = self.calculer_amortissement_composants(data.id_bien, data.exercice, base)
            annuite_comptable = result["annuite_totale_comptable"]
            taux_comptable = (annuite_comptable / data.valeur_origine) * 100 if data.valeur_origine > 0 else 0

        # Annuité fiscale (linéaire selon règles RDC)
        annuite_fiscale = self.calculer_annuite_lineaire_rdc(base, taux_fiscal, data.date_debut, data.exercice)
        ecart = self.calculer_ecart(annuite_comptable, annuite_fiscale)

        amortissement = Amortissement(
            id_bien=data.id_bien,
            exercice=data.exercice,
            methode=data.methode,
            valeur_origine=data.valeur_origine,
            valeur_residuelle=data.valeur_residuelle,
            duree_vie_comptable_ans=data.duree_vie_comptable_ans,
            duree_vie_fiscale_ans=duree_fiscale,
            taux_comptable=round(taux_comptable, 2),
            taux_fiscal=round(taux_fiscal, 2),
            coefficient_deg=data.coefficient_deg,
            jours_prorata=self.JOURS_ANNEE,
            date_mise_en_service=data.date_debut,
            unites_totales_prevues=data.unites_totales_prevues,
            unites_consommees_exercice=data.unites_consommees_exercice,
            production_totale_prevue=data.production_totale_prevue,
            production_reelle_exercice=data.production_reelle_exercice,
            duree_fournisseur=data.duree_fournisseur,
            jours_ouvres_mois=data.jours_ouvres_mois,
            jours_utilisation_annee=data.jours_utilisation_annee,
            annuite_comptable=round(annuite_comptable, 2),
            annuite_fiscale=round(annuite_fiscale, 2),
            ecart_a_reintegrer=round(ecart, 2),
            cumul_comptable=round(annuite_comptable, 2),
            cumul_fiscal=round(annuite_fiscale, 2),
            valeur_nette_comptable=round(data.valeur_origine - annuite_comptable, 2),
            valeur_nette_fiscale=round(data.valeur_origine - annuite_fiscale, 2),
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
            "total_amortissements_comptables": round(total_amortissements_comptables, 2),
            "total_amortissements_fiscaux": round(total_amortissements_fiscaux, 2),
            "total_ecarts_a_reintegrer": round(total_ecarts, 2),
            "economie_impot_annuelle": round(economie_impot, 2),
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
                "annuite_comptable": round(a.annuite_comptable, 2),
                "annuite_fiscale": round(a.annuite_fiscale, 2),
                "ecart_a_reintegrer": round(a.ecart_a_reintegrer, 2)
            }
            for a in amortissements
        ]

    def get_regles_configuration(self) -> List[Dict]:
        """Récupère toutes les règles de configuration"""
        regles = self.db.query(RegleAmortissement).all()
        return [
            {
                "id_regle": r.id_regle,
                "categorie_bien": r.categorie_bien,
                "duree_vie_ans": r.duree_vie_ans,
                "taux_fiscal": r.taux_fiscal,
                "coeff_deg_3_4_ans": r.coeff_deg_3_4_ans,
                "coeff_deg_5_6_ans": r.coeff_deg_5_6_ans,
                "coeff_deg_7_plus_ans": r.coeff_deg_7_plus_ans,
                "compte_dotation": r.compte_dotation,
                "base_jours_annee": r.base_jours_annee,
                "est_active": r.est_active
            }
            for r in regles
        ]

    def update_regle_configuration(self, id_regle: int, data: Dict, utilisateur: str) -> Optional[RegleAmortissement]:
        """Met à jour une règle de configuration"""
        regle = self.db.query(RegleAmortissement).filter(RegleAmortissement.id_regle == id_regle).first()
        if not regle:
            return None
        
        for key, value in data.items():
            if hasattr(regle, key):
                setattr(regle, key, value)
        
        regle.date_modification = datetime.utcnow()
        regle.modifie_par = utilisateur
        
        self.db.commit()
        self.db.refresh(regle)
        return regle