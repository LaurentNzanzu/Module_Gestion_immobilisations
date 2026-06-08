// frontend/src/components/amortissements/CalculAmortissement.jsx
import React, { useState, useEffect } from 'react';
import { amortissementsService } from '../../services/amortissements';
import { biensService } from '../../services/biens';

const formatApiError = (err) => {
    if (!err.response?.data?.detail) {
        return err.message || 'Une erreur est survenue';
    }
    const detail = err.response.data.detail;
    if (Array.isArray(detail)) {
        return detail
            .map(d => {
                const field = d.loc?.filter(l => l !== 'body').join('.') || 'champ';
                return `${field}: ${d.msg}`;
            })
            .join(', ');
    }
    if (typeof detail === 'string') {
        return detail;
    }
    if (typeof detail === 'object') {
        return JSON.stringify(detail);
    }
    return 'Erreur de validation';
};

const CalculAmortissement = ({ bienId, onSuccess, onCancel }) => {
    const [bien, setBien] = useState(null);
    const [regles, setRegles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingReglesError, setLoadingReglesError] = useState(false);
    const [showDetails, setShowDetails] = useState(false);
    const [calculPreview, setCalculPreview] = useState(null);
    const [formData, setFormData] = useState({
        id_bien: bienId || '',
        exercice: new Date().getFullYear(),
        methode: 'LINEAIRE',
        valeur_origine: '',
        valeur_residuelle: 0,
        duree_vie_comptable_ans: 5,
        duree_vie_fiscale_ans: 4,
        coefficient_deg: 2.0,
        date_acquisition: '',
        date_mise_en_service: '',
        unites_totales_prevues: '',
        unites_consommees_exercice: '',
        production_totale_prevue: '',
        production_reelle_exercice: '',
        duree_fournisseur: '',
        jours_ouvres_mois: 26,
        jours_utilisation_annee: 260
    });
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

    useEffect(() => {
        // Charger les données en parallèle
        const loadData = async () => {
            setLoading(true);
            setLoadingReglesError(false);
            
            try {
                // Essayer de charger les règles d'amortissement (optionnel)
                try {
                    const rulesData = await amortissementsService.getRegles();
                    setRegles(rulesData || []);
                } catch (rulesErr) {
                    console.warn('Impossible de charger les règles, utilisation des valeurs par défaut:', rulesErr);
                    setLoadingReglesError(true);
                    setRegles([]); // Valeurs par défaut
                }
                
                // Charger le bien
                if (bienId && bienId !== 'undefined' && bienId !== 'null') {
                    await loadBien(bienId);
                } else {
                    setLoading(false);
                }
            } catch (err) {
                console.error('Erreur générale:', err);
                setError('Erreur lors du chargement des données');
                setLoading(false);
            }
        };
        
        loadData();
    }, [bienId]);

    const loadBien = async (id) => {
        if (!id || isNaN(id) || parseInt(id) <= 0) {
            setError('Veuillez saisir un ID de bien valide');
            setLoading(false);
            return;
        }
        
        try {
            const data = await biensService.getById(parseInt(id));
            setBien(data);
            
            // Dates par défaut
            let dateAcquisition = '';
            let dateMiseEnService = '';
            
            if (data.date_acquisition) {
                dateAcquisition = data.date_acquisition.split('T')[0];
                dateMiseEnService = dateAcquisition;
            }
            
            // Déterminer la durée de vie par défaut selon le type de bien
            let dureeDefaut = 5;
            if (data.type_bien === 'vehicule') dureeDefaut = 5;
            else if (data.type_bien === 'machine') dureeDefaut = 8;
            else if (data.type_bien === 'ordinateur') dureeDefaut = 3;
            
            setFormData(prev => ({
                ...prev,
                id_bien: id,
                valeur_origine: data.prix_acquisition || '',
                duree_vie_comptable_ans: dureeDefaut,
                duree_vie_fiscale_ans: Math.max(dureeDefaut - 1, 3),
                coefficient_deg: 2.0,
                date_acquisition: dateAcquisition,
                date_mise_en_service: dateMiseEnService
            }));
            
            setLoading(false);
        } catch (err) {
            console.error('Erreur chargement bien:', err);
            const errorMessage = formatApiError(err);
            if (err.response?.status === 404) {
                setError(`Bien avec l'ID ${id} non trouvé`);
            } else {
                setError(errorMessage);
            }
            setBien(null);
            setLoading(false);
        }
    };

    const calculerJoursProrataLineaire = () => {
        if (!formData.date_mise_en_service) return 360;
        const dateDebut = new Date(formData.date_mise_en_service);
        const exercice = formData.exercice;
        const debutAnnee = new Date(exercice, 0, 1);
        if (dateDebut <= debutAnnee) return 360;
        const joursDansMois = 30;
        const moisEnCours = dateDebut.getMonth();
        const moisRestants = 12 - moisEnCours;
        const jourDansMois = dateDebut.getDate();
        const joursRestantsMois = Math.min(joursDansMois, 30) - jourDansMois + 1;
        const totalJours = joursRestantsMois + (moisRestants - 1) * joursDansMois;
        return Math.min(totalJours, 360);
    };

    const calculerMoisProrataDegressif = () => {
        if (!formData.date_acquisition) return 12;
        const dateDebut = new Date(formData.date_acquisition);
        const exercice = formData.exercice;
        const anneeAcquisition = dateDebut.getFullYear();
        const moisAcquisition = dateDebut.getMonth();
        if (anneeAcquisition < exercice) return 12;
        if (anneeAcquisition > exercice) return 0;
        return 12 - moisAcquisition;
    };

    const previewCalcul = () => {
        const base = parseFloat(formData.valeur_origine) - parseFloat(formData.valeur_residuelle);
        const dureeTotale = parseInt(formData.duree_vie_comptable_ans);
        let annuite = 0;
        let detail = '';
        
        if (formData.methode === 'LINEAIRE') {
            const taux = 100 / dureeTotale;
            const jours = calculerJoursProrataLineaire();
            annuite = base * (taux / 100) * (jours / 360);
            detail = `${base.toFixed(2)} × ${(taux/100).toFixed(4)} × (${jours}/360) = ${annuite.toFixed(2)}`;
        } else if (formData.methode === 'DEGRESSIF') {
            const coeff = parseFloat(formData.coefficient_deg) || 2.0;
            const tauxBase = 100 / dureeTotale;
            const tauxDeg = (tauxBase / 100) * coeff;
            const mois = calculerMoisProrataDegressif();
            annuite = base * tauxDeg * (mois / 12);
            detail = `${base.toFixed(2)} × ${(tauxBase/100 * coeff).toFixed(4)} × (${mois}/12) = ${annuite.toFixed(2)}`;
        }
        
        setCalculPreview({
            base: base,
            jours: formData.methode === 'LINEAIRE' ? calculerJoursProrataLineaire() : null,
            mois: formData.methode === 'DEGRESSIF' ? calculerMoisProrataDegressif() : null,
            taux: formData.methode === 'LINEAIRE' ? (100 / dureeTotale) : null,
            coefficient: formData.methode === 'DEGRESSIF' ? formData.coefficient_deg : null,
            annuite: annuite,
            detailCalcul: detail
        });
        setShowDetails(true);
    };

    const getDynamicFields = () => {
        const method = formData.methode;
        
        if (method === 'DEGRESSIF') {
            return (
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Coefficient dégressif</label>
                        <select
                            value={formData.coefficient_deg || 2.0}
                            onChange={(e) => setFormData({ ...formData, coefficient_deg: parseFloat(e.target.value) })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        >
                            <option value="1.5">1.5 (durée 3-4 ans)</option>
                            <option value="2.0">2.0 (durée 5-6 ans)</option>
                            <option value="2.5">2.5 (durée 7 ans et plus)</option>
                        </select>
                        <p className="text-xs text-gray-500 mt-1">Prorata dégressif : {calculerMoisProrataDegressif()} mois</p>
                    </div>
                    <div className="bg-blue-50 p-3 rounded-lg">
                        <p className="text-xs text-blue-600">
                            📅 Taux de base : {(100 / formData.duree_vie_comptable_ans).toFixed(2)}% × Coeff. {formData.coefficient_deg || '?'} = {(100 / formData.duree_vie_comptable_ans * (formData.coefficient_deg || 1)).toFixed(2)}%
                        </p>
                    </div>
                </div>
            );
        }
        
        if (method === 'LINEAIRE') {
            return (
                <div className="bg-blue-50 p-3 rounded-lg">
                    <p className="text-xs text-blue-600">
                        📅 Jours prorata : {calculerJoursProrataLineaire()} jours (base 360 jours)
                        <br/>
                        🗓️ Date mise en service : {formData.date_mise_en_service || 'Non définie'}
                    </p>
                </div>
            );
        }
        
        if (method === 'UNITE_PRODUCTION') {
            return (
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Unités totales prévues</label>
                        <input type="number" value={formData.unites_totales_prevues} onChange={(e) => setFormData({ ...formData, unites_totales_prevues: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg" placeholder="Ex: 100000" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Unités consommées</label>
                        <input type="number" value={formData.unites_consommees_exercice} onChange={(e) => setFormData({ ...formData, unites_consommees_exercice: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg" placeholder="Ex: 25000" />
                    </div>
                </div>
            );
        }
        
        if (method === 'SPECIFIQUE_OKAPI') {
            return (
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Durée fournisseur (heures)</label>
                        <input type="number" value={formData.duree_fournisseur} onChange={(e) => setFormData({ ...formData, duree_fournisseur: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg" placeholder="Ex: 7800" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Jours ouvrés / mois</label>
                        <input type="number" value={formData.jours_ouvres_mois} onChange={(e) => setFormData({ ...formData, jours_ouvres_mois: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Jours d'utilisation / an</label>
                        <input type="number" value={formData.jours_utilisation_annee} onChange={(e) => setFormData({ ...formData, jours_utilisation_annee: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg" placeholder="Ex: 260" />
                    </div>
                </div>
            );
        }
        
        if (method === 'COMPOSANTS') {
            return (
                <div className="bg-yellow-50 p-3 rounded-lg">
                    <p className="text-sm text-yellow-700">⚙️ L'amortissement par composants sera calculé automatiquement à partir des composants du bien.</p>
                </div>
            );
        }
        
        return null;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);
        setSuccess(null);
        
        try {
            const payload = {
                id_bien: parseInt(formData.id_bien),
                exercice: parseInt(formData.exercice),
                methode: formData.methode,
                valeur_origine: parseFloat(formData.valeur_origine),
                valeur_residuelle: parseFloat(formData.valeur_residuelle),
                duree_vie_comptable_ans: parseInt(formData.duree_vie_comptable_ans),
                duree_vie_fiscale_ans: parseInt(formData.duree_vie_fiscale_ans),
                coefficient_deg: formData.coefficient_deg ? parseFloat(formData.coefficient_deg) : null,
                date_acquisition: formData.date_acquisition ? new Date(formData.date_acquisition).toISOString() : null,
                date_mise_en_service: formData.date_mise_en_service ? new Date(formData.date_mise_en_service).toISOString() : null,
                unites_totales_prevues: formData.unites_totales_prevues ? parseInt(formData.unites_totales_prevues) : null,
                unites_consommees_exercice: formData.unites_consommees_exercice ? parseInt(formData.unites_consommees_exercice) : null,
                production_totale_prevue: formData.production_totale_prevue ? parseInt(formData.production_totale_prevue) : null,
                production_reelle_exercice: formData.production_reelle_exercice ? parseInt(formData.production_reelle_exercice) : null,
                duree_fournisseur: formData.duree_fournisseur ? parseInt(formData.duree_fournisseur) : null,
                jours_ouvres_mois: parseInt(formData.jours_ouvres_mois),
                jours_utilisation_annee: formData.jours_utilisation_annee ? parseInt(formData.jours_utilisation_annee) : null
            };
            
            await amortissementsService.create(payload);
            setSuccess('Amortissement calculé et enregistré avec succès !');
            
            if (onSuccess) {
                setTimeout(() => onSuccess(), 1500);
            }
        } catch (err) {
            console.error('Erreur calcul amortissement:', err);
            const errorMessage = formatApiError(err);
            setError(errorMessage);
            setTimeout(() => setError(null), 5000);
        } finally {
            setSubmitting(false);
        }
    };

    // Si encore en chargement
    if (loading) {
        return (
            <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
                <p className="mt-2 text-gray-500">Chargement des données du bien...</p>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-lg p-6">
            <h3 className="text-xl font-bold mb-4">Calculateur d'amortissement (SYSCOHADA RDC)</h3>
            
            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 border border-red-200">
                    <p className="text-sm">{error}</p>
                </div>
            )}
            
            {success && (
                <div className="bg-green-50 text-green-600 p-3 rounded-lg mb-4 border border-green-200">
                    {success}
                </div>
            )}
            
            {loadingReglesError && !error && (
                <div className="bg-yellow-50 text-yellow-700 p-2 rounded-lg mb-3 text-xs">
                    ⚠️ Utilisation des valeurs par défaut (règles non chargées)
                </div>
            )}
            
            {showDetails && calculPreview && (
                <div className="bg-gray-50 p-4 rounded-lg mb-4 border border-gray-200">
                    <div className="flex justify-between items-center mb-2">
                        <h4 className="font-bold text-gray-700">📊 Aperçu du calcul</h4>
                        <button onClick={() => setShowDetails(false)} className="text-gray-400 hover:text-gray-600">✕</button>
                    </div>
                    <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-500">Base amortissable:</span>
                            <span className="font-medium">{calculPreview.base.toFixed(2)} FCFA</span>
                        </div>
                        {calculPreview.jours && (
                            <div className="flex justify-between">
                                <span className="text-gray-500">Prorata (jours):</span>
                                <span>{calculPreview.jours}/360 jours</span>
                            </div>
                        )}
                        {calculPreview.mois && (
                            <div className="flex justify-between">
                                <span className="text-gray-500">Prorata (mois):</span>
                                <span>{calculPreview.mois}/12 mois</span>
                            </div>
                        )}
                        {calculPreview.taux && (
                            <div className="flex justify-between">
                                <span className="text-gray-500">Taux:</span>
                                <span>{calculPreview.taux.toFixed(2)}%</span>
                            </div>
                        )}
                        <div className="flex justify-between pt-2 border-t">
                            <span className="font-bold text-gray-700">Annuité:</span>
                            <span className="font-bold text-primary-600">{calculPreview.annuite.toFixed(2)} FCFA</span>
                        </div>
                    </div>
                </div>
            )}
            
            <form onSubmit={handleSubmit} className="space-y-4">
                {/* Infos bien chargé */}
                {bien && (
                    <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-sm text-gray-600">Bien concerné</p>
                        <p className="font-medium">{bien.marque || bien.fabricant} {bien.modele || ''}</p>
                        <p className="text-xs text-gray-400">Type: {bien.type_bien} | ID: #{bien.id_bien}</p>
                    </div>
                )}
                
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Exercice</label>
                        <input 
                            type="number" 
                            value={formData.exercice} 
                            onChange={(e) => setFormData({ ...formData, exercice: parseInt(e.target.value) })} 
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg" 
                            required 
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Méthode</label>
                        <select 
                            value={formData.methode} 
                            onChange={(e) => setFormData({ ...formData, methode: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        >
                            <option value="LINEAIRE">Linéaire (base 360 jours - RDC)</option>
                            <option value="DEGRESSIF">Dégressif (mois complets - RDC)</option>
                            <option value="UNITE_PRODUCTION">Unités de production</option>
                            <option value="COMPOSANTS">Par composants (OHADA)</option>
                            <option value="SPECIFIQUE_OKAPI">Spécifique OKAPI</option>
                        </select>
                    </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Valeur d'origine (FCFA) *</label>
                        <input 
                            type="number" 
                            step="0.01" 
                            value={formData.valeur_origine} 
                            onChange={(e) => setFormData({ ...formData, valeur_origine: e.target.value })} 
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg" 
                            required 
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Valeur résiduelle (FCFA)</label>
                        <input 
                            type="number" 
                            step="0.01" 
                            value={formData.valeur_residuelle} 
                            onChange={(e) => setFormData({ ...formData, valeur_residuelle: e.target.value })} 
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg" 
                        />
                    </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Durée comptable (années) *</label>
                        <input 
                            type="number" 
                            value={formData.duree_vie_comptable_ans} 
                            onChange={(e) => setFormData({ ...formData, duree_vie_comptable_ans: e.target.value })} 
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg" 
                            required 
                        />
                        <p className="text-xs text-gray-500 mt-1">Suggestion: Véhicule:5, Machine:8, Ordinateur:3</p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Durée fiscale (années)</label>
                        <input 
                            type="number" 
                            value={formData.duree_vie_fiscale_ans} 
                            onChange={(e) => setFormData({ ...formData, duree_vie_fiscale_ans: e.target.value })} 
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg" 
                        />
                    </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date d'acquisition *</label>
                        <input 
                            type="date" 
                            value={formData.date_acquisition} 
                            onChange={(e) => { setFormData({ ...formData, date_acquisition: e.target.value }); setShowDetails(false); }} 
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg" 
                            required 
                        />
                        <p className="text-xs text-gray-500 mt-1">Pour le calcul dégressif (départ au 1er du mois)</p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date mise en service *</label>
                        <input 
                            type="date" 
                            value={formData.date_mise_en_service} 
                            onChange={(e) => { setFormData({ ...formData, date_mise_en_service: e.target.value }); setShowDetails(false); }} 
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg" 
                            required 
                        />
                        <p className="text-xs text-gray-500 mt-1">Pour le calcul linéaire (prorata jours)</p>
                    </div>
                </div>
                
                {getDynamicFields()}
                
                <div className="flex gap-3 pt-4 border-t">
                    <button type="button" onClick={previewCalcul} className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600">
                        Aperçu calcul
                    </button>
                    <button type="submit" disabled={submitting} className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50">
                        {submitting ? 'Calcul en cours...' : 'Calculer et enregistrer'}
                    </button>
                    {onCancel && (
                        <button type="button" onClick={onCancel} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                            Annuler
                        </button>
                    )}
                </div>
            </form>
        </div>
    );
};

export default CalculAmortissement;