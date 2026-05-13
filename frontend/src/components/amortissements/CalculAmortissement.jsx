import React, { useState, useEffect } from 'react';
import { amortissementsService } from '../../services/amortissements';
import { biensService } from '../../services/biens';

const CalculAmortissement = ({ bienId, onSuccess }) => {
    const [bien, setBien] = useState(null);
    const [loadingBien, setLoadingBien] = useState(true);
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
    }, [bienId]);

    const loadBien = async (id) => {
    // ✅ Validation : ID doit être un nombre positif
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
        setFormData(prev => ({
            ...prev,
            id_bien: id,
            valeur_origine: data.prix_acquisition || '',
            duree_vie_comptable_ans: data.duree_vie_comptable_ans || 5,
            duree_vie_fiscale_ans: data.duree_vie_fiscale_ans || 4
        }));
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
                            <option value="1.25">1.25 (durée 3-4 ans)</option>
                            <option value="1.75">1.75 (durée 5-6 ans)</option>
                            <option value="2.25">2.25 (durée 7 ans et plus)</option>
                        </select>
                    </div>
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

    if (loadingBien) {
        return (
            <div className="bg-white rounded-lg shadow p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
                <p className="mt-2 text-gray-500">Chargement du bien...</p>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-xl font-bold mb-4">Calculateur d'amortissement</h3>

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
                            <option value="LINEAIRE">Linéaire</option>
                            <option value="DEGRESSIF">Dégressif</option>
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
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Date début amortissement</label>
                    <input
                        type="date"
                        value={formData.date_debut}
                        onChange={(e) => setFormData({ ...formData, date_debut: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        required
                    />
                </div>

                {getDynamicFields()}

                <div className="flex justify-end gap-3 pt-4 border-t">
                    <button
                        type="button"
                        onClick={() => onSuccess && onSuccess()}
                        className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                    >
                        Annuler
                    </button>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50"
                    >
                        {submitting ? 'Calcul en cours...' : 'Calculer et enregistrer'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default CalculAmortissement;