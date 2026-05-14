import React, { useState, useEffect } from 'react';
import { amortissementsService } from '../../services/amortissements';
import { biensService } from '../../services/biens';

const CalculAmortissement = ({ bienId, onSuccess }) => {
    const [bien, setBien] = useState(null);
    const [regles, setRegles] = useState([]);
    const [loadingBien, setLoadingBien] = useState(true);
    const [loadingRegles, setLoadingRegles] = useState(true);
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
        coefficient_deg: 1.75,
        unites_totales_prevues: '',
        unites_consommees_exercice: '',
        production_totale_prevue: '',
        production_reelle_exercice: '',
        duree_fournisseur: '',
        jours_ouvres_mois: 26,
        jours_utilisation_annee: 260,
        date_debut: new Date().toISOString().split('T')[0]
    });
    
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

    useEffect(() => {
        if (bienId && !formData.id_bien) {
            loadBien(bienId);
        } else if (!bienId) {
            setLoadingBien(false);
        }
        loadRegles();
    }, [bienId]);

    const loadRegles = async () => {
        try {
            setLoadingRegles(true);
            const data = await amortissementsService.getRegles();
            setRegles(data);
        } catch (err) {
            console.error('Erreur chargement règles:', err);
        } finally {
            setLoadingRegles(false);
        }
    };

    const loadBien = async (id) => {
        if (!id || isNaN(id) || parseInt(id) <= 0) {
            setError('Veuillez saisir un ID de bien valide (nombre positif)');
            setLoadingBien(false);
            return;
        }
        
        try {
            setLoadingBien(true);
            setError(null);
            const data = await biensService.getById(parseInt(id));
            setBien(data);
            
            const regleCategorie = regles.find(r => r.categorie_bien === data.type_bien);
            if (regleCategorie) {
                setFormData(prev => ({
                    ...prev,
                    id_bien: id,
                    valeur_origine: data.prix_acquisition || '',
                    duree_vie_comptable_ans: data.duree_vie_comptable_ans || regleCategorie.duree_vie_ans,
                    duree_vie_fiscale_ans: regleCategorie.duree_vie_ans,
                    coefficient_deg: regleCategorie.coeff_deg_5_6_ans
                }));
            } else {
                setFormData(prev => ({
                    ...prev,
                    id_bien: id,
                    valeur_origine: data.prix_acquisition || '',
                    duree_vie_comptable_ans: data.duree_vie_comptable_ans || 5,
                    duree_vie_fiscale_ans: 4
                }));
            }
        } catch (err) {
            console.error('Erreur chargement bien:', err);
            if (err.response?.status === 404) {
                setError(`Bien avec l'ID ${id} non trouvé`);
            } else {
                setError('Impossible de charger les informations du bien');
            }
            setBien(null);
        } finally {
            setLoadingBien(false);
        }
    };

    const calculerJoursProrata = () => {
        const dateDebut = new Date(formData.date_debut);
        const exercice = formData.exercice;
        const debutAnnee = new Date(exercice, 0, 1);
        
        if (dateDebut <= debutAnnee) return 360;
        
        const joursDansMois = 30;
        const moisRestants = 12 - dateDebut.getMonth();
        const joursRestantsMois = joursDansMois - dateDebut.getDate() + 1;
        
        return joursRestantsMois + (moisRestants - 1) * joursDansMois;
    };

    const calculerMoisProrata = () => {
        const dateDebut = new Date(formData.date_debut);
        const exercice = formData.exercice;
        const debutMois = new Date(dateDebut.getFullYear(), dateDebut.getMonth(), 1);
        
        if (debutMois.getFullYear() < exercice) return 12;
        if (debutMois.getFullYear() > exercice) return 0;
        return 12 - debutMois.getMonth();
    };

    const previewCalcul = () => {
        const base = parseFloat(formData.valeur_origine) - parseFloat(formData.valeur_residuelle);
        const jours = calculerJoursProrata();
        const mois = calculerMoisProrata();
        const tauxComptable = 100 / formData.duree_vie_comptable_ans;
        
        let annuite = 0;
        if (formData.methode === 'LINEAIRE') {
            annuite = base * (tauxComptable / 100) * (jours / 360);
        } else if (formData.methode === 'DEGRESSIF') {
            const tauxDeg = (tauxComptable / 100) * formData.coefficient_deg;
            annuite = base * tauxDeg * (mois / 12);
        }
        
        setCalculPreview({
            base: base,
            jours: jours,
            mois: mois,
            taux: tauxComptable,
            annuite: annuite,
            detailCalcul: formData.methode === 'LINEAIRE' 
                ? `${base.toFixed(2)} × ${(tauxComptable / 100).toFixed(4)} × (${jours}/360) = ${annuite.toFixed(2)}`
                : `${base.toFixed(2)} × ${(tauxComptable / 100 * formData.coefficient_deg).toFixed(4)} × (${mois}/12) = ${annuite.toFixed(2)}`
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
                            value={formData.coefficient_deg}
                            onChange={(e) => setFormData({ ...formData, coefficient_deg: parseFloat(e.target.value) })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        >
                            <option value="1.5">1.5 (durée 3-4 ans)</option>
                            <option value="2.0">2.0 (durée 5-6 ans)</option>
                            <option value="2.5">2.5 (durée 7 ans et plus)</option>
                        </select>
                        <p className="text-xs text-gray-500 mt-1">Prorata en mois complets (RDC)</p>
                    </div>
                    <div className="bg-blue-50 p-3 rounded-lg">
                        <p className="text-xs text-blue-600">
                            📅 Mois prorata: {calculerMoisProrata()} mois
                        </p>
                    </div>
                </div>
            );
        }

        if (method === 'LINEAIRE') {
            return (
                <div className="bg-blue-50 p-3 rounded-lg">
                    <p className="text-xs text-blue-600">
                        📅 Jours prorata: {calculerJoursProrata()} jours (base 360 jours - RDC)
                    </p>
                </div>
            );
        }

        if (method === 'UNITE_PRODUCTION') {
            return (
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Unités totales prévues</label>
                        <input
                            type="number"
                            value={formData.unites_totales_prevues}
                            onChange={(e) => setFormData({ ...formData, unites_totales_prevues: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            placeholder="Ex: 100000"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Unités consommées dans l'exercice</label>
                        <input
                            type="number"
                            value={formData.unites_consommees_exercice}
                            onChange={(e) => setFormData({ ...formData, unites_consommees_exercice: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            placeholder="Ex: 25000"
                            required
                        />
                    </div>
                </div>
            );
        }

        if (method === 'SPECIFIQUE_OKAPI') {
            return (
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Durée fournisseur (DF)</label>
                        <input
                            type="number"
                            value={formData.duree_fournisseur}
                            onChange={(e) => setFormData({ ...formData, duree_fournisseur: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            placeholder="Ex: 7800"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Jours ouvrés par mois</label>
                        <input
                            type="number"
                            value={formData.jours_ouvres_mois}
                            onChange={(e) => setFormData({ ...formData, jours_ouvres_mois: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Jours d'utilisation dans l'année</label>
                        <input
                            type="number"
                            value={formData.jours_utilisation_annee}
                            onChange={(e) => setFormData({ ...formData, jours_utilisation_annee: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            placeholder="Ex: 260"
                            required
                        />
                    </div>
                </div>
            );
        }

        if (method === 'COMPOSANTS') {
            return (
                <div className="bg-yellow-50 p-3 rounded-lg">
                    <p className="text-sm text-yellow-700">
                        ⚙️ L'amortissement par composants sera calculé automatiquement à partir des composants du bien.
                    </p>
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
                ...formData,
                valeur_origine: parseFloat(formData.valeur_origine),
                valeur_residuelle: parseFloat(formData.valeur_residuelle),
                duree_vie_comptable_ans: parseInt(formData.duree_vie_comptable_ans),
                duree_vie_fiscale_ans: parseInt(formData.duree_vie_fiscale_ans),
                coefficient_deg: formData.coefficient_deg ? parseFloat(formData.coefficient_deg) : null,
                unites_totales_prevues: formData.unites_totales_prevues ? parseInt(formData.unites_totales_prevues) : null,
                unites_consommees_exercice: formData.unites_consommees_exercice ? parseInt(formData.unites_consommees_exercice) : null,
                production_totale_prevue: formData.production_totale_prevue ? parseInt(formData.production_totale_prevue) : null,
                production_reelle_exercice: formData.production_reelle_exercice ? parseInt(formData.production_reelle_exercice) : null,
                duree_fournisseur: formData.duree_fournisseur ? parseInt(formData.duree_fournisseur) : null,
                jours_ouvres_mois: parseInt(formData.jours_ouvres_mois),
                jours_utilisation_annee: formData.jours_utilisation_annee ? parseInt(formData.jours_utilisation_annee) : null,
                date_debut: new Date(formData.date_debut).toISOString()
            };

            await amortissementsService.create(payload);
            setSuccess('Amortissement calculé et enregistré avec succès');
            setTimeout(() => {
                if (onSuccess) onSuccess();
            }, 1500);
        } catch (err) {
            console.error('Erreur calcul amortissement:', err);
            setError(err.response?.data?.detail || 'Erreur lors du calcul');
        } finally {
            setSubmitting(false);
        }
    };

    if (loadingBien || loadingRegles) {
        return (
            <div className="bg-white rounded-lg shadow p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
                <p className="mt-2 text-gray-500">Chargement...</p>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-xl font-bold mb-4">Calculateur d'amortissement (RDC/SYSCOHADA)</h3>

            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 border border-red-200">
                    {error}
                </div>
            )}

            {success && (
                <div className="bg-green-50 text-green-600 p-3 rounded-lg mb-4 border border-green-200">
                    {success}
                </div>
            )}

            {showDetails && calculPreview && (
                <div className="bg-gray-50 p-4 rounded-lg mb-4 border border-gray-200">
                    <div className="flex justify-between items-center mb-2">
                        <h4 className="font-bold text-gray-700">📊 Aperçu du calcul</h4>
                        <button onClick={() => setShowDetails(false)} className="text-gray-400 hover:text-gray-600">✕</button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="text-gray-500">Base amortissable:</div>
                        <div className="font-medium">{calculPreview.base.toFixed(2)} FCFA</div>
                        <div className="text-gray-500">Prorata:</div>
                        <div className="font-medium">{calculPreview.jours} jours / {calculPreview.mois} mois</div>
                        <div className="text-gray-500">Taux:</div>
                        <div className="font-medium">{calculPreview.taux.toFixed(2)}%</div>
                        <div className="text-gray-500">Détail:</div>
                        <div className="font-mono text-xs">{calculPreview.detailCalcul}</div>
                        <div className="text-gray-500 font-bold">Annuité:</div>
                        <div className="font-bold text-primary-600">{calculPreview.annuite.toFixed(2)} FCFA</div>
                    </div>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                {!bienId && (
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Bien *</label>
                        <input
                            type="number"
                            placeholder="ID du bien"
                            value={formData.id_bien}
                            onChange={(e) => {
                                setFormData({ ...formData, id_bien: e.target.value });
                                if (e.target.value) loadBien(parseInt(e.target.value));
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            required
                        />
                    </div>
                )}

                {bien && (
                    <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-sm text-gray-600">Bien sélectionné</p>
                        <p className="font-medium">{bien.marque || bien.fabricant} {bien.modele || ''}</p>
                        <p className="text-xs text-gray-400">Type: {bien.type_bien}</p>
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
                        <label className="block text-sm font-medium text-gray-700 mb-1">Valeur d'origine (FCFA)</label>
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
                        <label className="block text-sm font-medium text-gray-700 mb-1">Durée comptable (années)</label>
                        <input
                            type="number"
                            value={formData.duree_vie_comptable_ans}
                            onChange={(e) => setFormData({ ...formData, duree_vie_comptable_ans: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Durée fiscale (années)</label>
                        <input
                            type="number"
                            value={formData.duree_vie_fiscale_ans}
                            onChange={(e) => setFormData({ ...formData, duree_vie_fiscale_ans: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            required
                        />
                        <p className="text-xs text-gray-500 mt-1">Selon règles RDC/DGI</p>
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Date de mise en service</label>
                    <input
                        type="date"
                        value={formData.date_debut}
                        onChange={(e) => {
                            setFormData({ ...formData, date_debut: e.target.value });
                            setShowDetails(false);
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        required
                    />
                </div>

                {getDynamicFields()}

                <div className="flex gap-3 pt-4 border-t">
                    <button
                        type="button"
                        onClick={previewCalcul}
                        className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
                    >
                        Aperçu calcul
                    </button>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50"
                    >
                        {submitting ? 'Calcul en cours...' : 'Calculer et enregistrer'}
                    </button>
                    <button
                        type="button"
                        onClick={() => onSuccess && onSuccess()}
                        className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                    >
                        Annuler
                    </button>
                </div>
            </form>
        </div>
    );
};

export default CalculAmortissement;