# backend/app/services/rapport_service.py
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, extract
from typing import Dict, Any, List, Optional, Tuple
from datetime import datetime, date
from decimal import Decimal

from ..models.bien import Bien, EtatBien
from ..models.panne import Panne, StatutPanne, TypePanne
from ..models.maintenance import Maintenance, StatutMaintenance, TypeMaintenance
from ..models.amortissement import Amortissement
from ..models.ecriture_comptable import EcritureComptable, TypeOperationEnum, StatutEcriture


class RapportService:
    def __init__(self, db: Session):
        self.db = db

    def _date_to_datetime(self, d: date) -> datetime:
        """Convertit une date en datetime avec heure 00:00:00"""
        if isinstance(d, datetime):
            return d
        return datetime.combine(d, datetime.min.time())

    def get_rapport_financier(
        self,
        date_debut: date,
        date_fin: date
    ) -> Dict[str, Any]:
        """
        Génère le rapport financier sur une période donnée.
        
        Retourne:
            - valeur_acquisition_totale: Somme des prix d'acquisition des biens
            - cout_pannes_total: Somme des coûts de réparation des pannes
            - cout_maintenances_total: Somme des coûts des maintenances
            - dotation_amortissements_total: Somme des dotations aux amortissements
            - details_biens: Liste détaillée des biens
            - details_pannes: Liste détaillée des pannes
            - details_maintenances: Liste détaillée des maintenances
        """
        date_debut_dt = self._date_to_datetime(date_debut)
        date_fin_dt = self._date_to_datetime(date_fin)
        
        # 1. Valeur totale d'acquisition des biens
        valeur_acquisition = self.db.query(func.sum(Bien.prix_acquisition)).scalar() or 0
        
        # 2. Coût total des pannes sur la période
        cout_pannes = self.db.query(func.sum(Panne.cout_total_reparation)).filter(
            Panne.date_declaration >= date_debut_dt,
            Panne.date_declaration <= date_fin_dt,
            Panne.statut == StatutPanne.TERMINEE
        ).scalar() or 0
        
        # 3. Coût total des maintenances sur la période
        cout_maintenances = self.db.query(func.sum(Maintenance.cout)).filter(
            Maintenance.date_debut_reelle >= date_debut_dt,
            Maintenance.date_debut_reelle <= date_fin_dt,
            Maintenance.statut == StatutMaintenance.TERMINEE
        ).scalar() or 0
        
        # 4. Dotation aux amortissements sur la période
        # Récupérer les amortissements dont l'exercice correspond à la période
        annee_debut = date_debut.year
        annee_fin = date_fin.year
        
        dotation_amortissements = self.db.query(func.sum(Amortissement.annuite_comptable)).filter(
            Amortissement.exercice >= annee_debut,
            Amortissement.exercice <= annee_fin,
            Amortissement.statut == "EN_COURS"
        ).scalar() or 0
        
        # 5. Détail des biens (pour export)
        biens = self.db.query(
            Bien.id_bien,
            Bien.qr_code,
            Bien.date_acquisition,
            Bien.prix_acquisition,
            Bien.etat,
            Bien.localisation,
            Bien.type_bien
        ).all()
        
        details_biens = [
            {
                "id": b.id_bien,
                "qr_code": b.qr_code,
                "date_acquisition": b.date_acquisition.strftime("%d/%m/%Y") if b.date_acquisition else "",
                "prix_acquisition": float(b.prix_acquisition) if b.prix_acquisition else 0,
                "etat": b.etat.value if b.etat else "",
                "localisation": b.localisation or "",
                "type": b.type_bien or ""
            }
            for b in biens
        ]
        
        # 6. Détail des pannes sur la période
        pannes = self.db.query(
            Panne.id_panne,
            Panne.id_bien,
            Panne.date_declaration,
            Panne.type_panne,
            Panne.priorite,
            Panne.statut,
            Panne.cout_total_reparation,
            Panne.date_fin
        ).filter(
            Panne.date_declaration >= date_debut_dt,
            Panne.date_declaration <= date_fin_dt
        ).all()
        
        details_pannes = [
            {
                "id": p.id_panne,
                "bien_id": p.id_bien,
                "date_declaration": p.date_declaration.strftime("%d/%m/%Y %H:%M") if p.date_declaration else "",
                "type": p.type_panne.value if p.type_panne else "",
                "priorite": p.priorite.value if p.priorite else "",
                "statut": p.statut.value if p.statut else "",
                "cout": float(p.cout_total_reparation) if p.cout_total_reparation else 0,
                "date_resolution": p.date_fin.strftime("%d/%m/%Y") if p.date_fin else ""
            }
            for p in pannes
        ]
        
        # 7. Détail des maintenances sur la période
        maintenances = self.db.query(
            Maintenance.id_maintenance,
            Maintenance.id_bien,
            Maintenance.type_maintenance,
            Maintenance.statut,
            Maintenance.date_planifiee,
            Maintenance.date_debut_reelle,
            Maintenance.date_fin_reelle,
            Maintenance.cout,
            Maintenance.description
        ).filter(
            Maintenance.date_debut_reelle >= date_debut_dt,
            Maintenance.date_debut_reelle <= date_fin_dt
        ).all()
        
        details_maintenances = [
            {
                "id": m.id_maintenance,
                "bien_id": m.id_bien,
                "type": m.type_maintenance.value if m.type_maintenance else "",
                "statut": m.statut.value if m.statut else "",
                "date_planifiee": m.date_planifiee.strftime("%d/%m/%Y") if m.date_planifiee else "",
                "date_debut": m.date_debut_reelle.strftime("%d/%m/%Y") if m.date_debut_reelle else "",
                "date_fin": m.date_fin_reelle.strftime("%d/%m/%Y") if m.date_fin_reelle else "",
                "cout": float(m.cout) if m.cout else 0,
                "description": m.description or ""
            }
            for m in maintenances
        ]
        
        return {
            "periode": {
                "debut": date_debut.strftime("%d/%m/%Y"),
                "fin": date_fin.strftime("%d/%m/%Y")
            },
            "synthese": {
                "valeur_acquisition_totale": float(valeur_acquisition),
                "cout_pannes_total": float(cout_pannes),
                "cout_maintenances_total": float(cout_maintenances),
                "dotation_amortissements_total": float(dotation_amortissements),
                "total_depenses": float(cout_pannes + cout_maintenances)
            },
            "details_biens": details_biens,
            "details_pannes": details_pannes,
            "details_maintenances": details_maintenances,
            "nombre_biens": len(details_biens),
            "nombre_pannes": len(details_pannes),
            "nombre_maintenances": len(details_maintenances)
        }

    def get_rapport_technique(
        self,
        date_debut: date,
        date_fin: date
    ) -> Dict[str, Any]:
        """
        Génère le rapport technique sur une période donnée.
        
        Retourne:
            - repartition_etats: Distribution des biens par état
            - pannes_par_type: Nombre de pannes par type
            - taux_resolution_maintenances: Taux de résolution des maintenances
            - top_biens_pannes: Biens les plus en panne
            - maintenances_preventives: Comptage des maintenances préventives vs correctives
        """
        date_debut_dt = self._date_to_datetime(date_debut)
        date_fin_dt = self._date_to_datetime(date_fin)
        
        # 1. Répartition des biens par état
        repartition_etats = self.db.query(
            Bien.etat,
            func.count(Bien.id_bien)
        ).group_by(Bien.etat).all()
        
        repartition_etats_dict = {
            e.value if e else "INCONNU": c for e, c in repartition_etats
        }
        
        # 2. Pannes par type (sur la période)
        pannes_par_type = self.db.query(
            Panne.type_panne,
            func.count(Panne.id_panne)
        ).filter(
            Panne.date_declaration >= date_debut_dt,
            Panne.date_declaration <= date_fin_dt
        ).group_by(Panne.type_panne).all()
        
        pannes_par_type_dict = {
            t.value if t else "AUTRE": c for t, c in pannes_par_type
        }
        
        # 3. Taux de résolution des maintenances
        total_maintenances = self.db.query(func.count(Maintenance.id_maintenance)).filter(
            Maintenance.date_debut_reelle >= date_debut_dt,
            Maintenance.date_debut_reelle <= date_fin_dt
        ).scalar() or 0
        
        maintenances_terminees = self.db.query(func.count(Maintenance.id_maintenance)).filter(
            Maintenance.date_debut_reelle >= date_debut_dt,
            Maintenance.date_debut_reelle <= date_fin_dt,
            Maintenance.statut == StatutMaintenance.TERMINEE
        ).scalar() or 0
        
        taux_resolution = (maintenances_terminees / total_maintenances * 100) if total_maintenances > 0 else 0
        
        # 4. Top 5 biens les plus en panne
        top_biens_pannes = self.db.query(
            Panne.id_bien,
            Bien.qr_code,
            func.count(Panne.id_panne).label('nb_pannes')
        ).join(Bien, Panne.id_bien == Bien.id_bien).filter(
            Panne.date_declaration >= date_debut_dt,
            Panne.date_declaration <= date_fin_dt
        ).group_by(Panne.id_bien, Bien.qr_code).order_by(func.count(Panne.id_panne).desc()).limit(5).all()
        
        top_biens_list = [
            {
                "bien_id": b.id_bien,
                "qr_code": b.qr_code,
                "nb_pannes": nb
            }
            for b, nb in [(b, nb) for b, nb in top_biens_pannes]
        ]
        
        # 5. Maintenances préventives vs correctives
        maintenances_preventives = self.db.query(func.count(Maintenance.id_maintenance)).filter(
            Maintenance.date_debut_reelle >= date_debut_dt,
            Maintenance.date_debut_reelle <= date_fin_dt,
            Maintenance.type_maintenance == TypeMaintenance.PREVENTIVE
        ).scalar() or 0
        
        maintenances_correctives = self.db.query(func.count(Maintenance.id_maintenance)).filter(
            Maintenance.date_debut_reelle >= date_debut_dt,
            Maintenance.date_debut_reelle <= date_fin_dt,
            Maintenance.type_maintenance == TypeMaintenance.CORRECTIVE
        ).scalar() or 0
        
        # 6. Taux d'occupation (biens actifs vs réformés)
        biens_actifs = self.db.query(func.count(Bien.id_bien)).filter(
            Bien.etat.in_([EtatBien.NEUF, EtatBien.BON, EtatBien.USAGE])
        ).scalar() or 0
        
        biens_reformes = self.db.query(func.count(Bien.id_bien)).filter(
            Bien.etat == EtatBien.REFORME
        ).scalar() or 0
        
        total_biens = biens_actifs + biens_reformes
        taux_occupation = (biens_actifs / total_biens * 100) if total_biens > 0 else 0
        
        # 7. Détail des pannes pour export
        pannes_detail = self.db.query(
            Panne.id_panne,
            Panne.id_bien,
            Panne.date_declaration,
            Panne.type_panne,
            Panne.priorite,
            Panne.statut,
            Panne.date_debut,     
            Panne.date_fin,  
            Panne.cout_total_reparation
        ).filter(
            Panne.date_declaration >= date_debut_dt,
            Panne.date_declaration <= date_fin_dt
        ).all()
        
        details_pannes = [
            {
                "id": p.id_panne,
                "bien_id": p.id_bien,
                "date_declaration": p.date_declaration.strftime("%d/%m/%Y"),
                "type": p.type_panne.value if p.type_panne else "",
                "priorite": p.priorite.value if p.priorite else "",
                "statut": p.statut.value if p.statut else "",
                "duree_resolution": (p.date_fin - p.date_debut).days if p.date_debut and p.date_fin else 0,
                "cout": float(p.cout_total_reparation) if p.cout_total_reparation else 0
            }
            for p in pannes_detail
        ]
        
        return {
            "periode": {
                "debut": date_debut.strftime("%d/%m/%Y"),
                "fin": date_fin.strftime("%d/%m/%Y")
            },
            "synthese": {
                "total_biens": total_biens,
                "biens_actifs": biens_actifs,
                "biens_reformes": biens_reformes,
                "taux_occupation": round(taux_occupation, 2),
                "total_pannes": len(pannes_detail),
                "total_maintenances": total_maintenances,
                "taux_resolution_maintenances": round(taux_resolution, 2)
            },
            "repartition_etats": repartition_etats_dict,
            "pannes_par_type": pannes_par_type_dict,
            "maintenances": {
                "preventives": maintenances_preventives,
                "correctives": maintenances_correctives
            },
            "top_biens_pannes": top_biens_list,
            "details_pannes": details_pannes
        }

    def get_rapport_amortissements(
        self,
        annee: int
    ) -> Dict[str, Any]:
        """
        Génère le rapport des amortissements pour une année donnée.
        """
        amortissements = self.db.query(
            Amortissement.id_amortissement,
            Amortissement.id_bien,
            Amortissement.exercice,
            Amortissement.methode,
            Amortissement.annuite_comptable,
            Amortissement.valeur_origine,
            Amortissement.valeur_residuelle,
            Bien.qr_code,
            Bien.type_bien
        ).join(Bien, Amortissement.id_bien == Bien.id_bien).filter(
            Amortissement.exercice == annee
        ).all()
        
        details = []
        total_dotations = 0
        
        for a in amortissements:
            montant = float(a.annuite_comptable) if a.annuite_comptable else 0
            total_dotations += montant
            details.append({
                "id_amortissement": a.id_amortissement,
                "bien_id": a.id_bien,
                "qr_code": a.qr_code,
                "type_bien": a.type_bien or "",
                "exercice": a.exercice,
                "methode": a.methode.value if a.methode else "",
                "valeur_origine": float(a.valeur_origine) if a.valeur_origine else 0,
                "valeur_residuelle": float(a.valeur_residuelle) if a.valeur_residuelle else 0,
                "annuite": montant
            })
        
        return {
            "annee": annee,
            "total_dotations": round(total_dotations, 2),
            "nombre_biens_amortis": len(details),
            "details": details
        }