// frontend/src/components/amortissements/GestionReglesAmortissement.jsx
import React, { useState, useEffect } from 'react';
import { amortissementsService } from '../../services/amortissements';

// Fonction utilitaire pour formater les erreurs FastAPI
const formatApiError = (err) => {
    if (err.response?.data?.detail) {
        if (Array.isArray(err.response.data.detail)) {
            return err.response.data.detail
                .map(d => {
                    const field = d.loc?.filter(l => l !== 'body').join('.') || 'champ';
                    return `${field}: ${d.msg}`;
                })
                .join(', ');
        }
        if (typeof err.response.data.detail === 'string') {
            return err.response.data.detail;
        }
    }
    return err.message || 'Une erreur est survenue';
};

const GestionReglesAmortissement = () => {
    const [regles, setRegles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [editingRegle, setEditingRegle] = useState(null);
    const [formData, setFormData] = useState({
        categorie_bien: '',
        duree_vie_ans: 5,
        taux_fiscal: 20.0,
        coeff_deg_3_4_ans: 1.5,
        coeff_deg_5_6_ans: 2.0,
        coeff_deg_7_plus_ans: 2.5,
        compte_dotation: '6812',
        compte_amortissement: '',
        compte_depreciation: '29',
        base_jours_annee: 360,
        prorata_debut_mois: true,
        est_active: true
    });

    const categoriesDisponibles = [
        'vehicule',
        'machine',
        'ordinateur',
        'mobilier',
        'autre'
    ];

    useEffect(() => {
        fetchRegles();
    }, []);

    const fetchRegles = async () => {
        try {
            setLoading(true);
            const data = await amortissementsService.getRegles();
            setRegles(data);
        } catch (err) {
            console.error('Erreur chargement règles:', err);
            const errorMessage = formatApiError(err);
            setError(errorMessage);
            setTimeout(() => setError(null), 5000);
        } finally {
            setLoading(false);
        }
    };

    const handleInitialiserDefaults = async () => {
        if (!window.confirm('⚠️ Cette action va ajouter les règles par défaut pour toutes les catégories manquantes. Continuer ?')) {
            return;
        }

        try {
            setLoading(true);
            const nouvellesRegles = await amortissementsService.initialiserReglesDefault();
            setSuccess(`${nouvellesRegles.length} règles par défaut ajoutées avec succès`);
            await fetchRegles();
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            console.error('Erreur initialisation:', err);
            const errorMessage = formatApiError(err);
            setError(errorMessage);
            setTimeout(() => setError(null), 5000);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (regle = null) => {
        if (regle) {
            setEditingRegle(regle);
            setFormData({
                categorie_bien: regle.categorie_bien,
                duree_vie_ans: regle.duree_vie_ans,
                taux_fiscal: regle.taux_fiscal,
                coeff_deg_3_4_ans: regle.coeff_deg_3_4_ans,
                coeff_deg_5_6_ans: regle.coeff_deg_5_6_ans,
                coeff_deg_7_plus_ans: regle.coeff_deg_7_plus_ans,
                compte_dotation: regle.compte_dotation,
                compte_amortissement: regle.compte_amortissement || '',
                compte_depreciation: regle.compte_depreciation,
                base_jours_annee: regle.base_jours_annee,
                prorata_debut_mois: regle.prorata_debut_mois,
                est_active: regle.est_active
            });
        } else {
            setEditingRegle(null);
            setFormData({
                categorie_bien: '',
                duree_vie_ans: 5,
                taux_fiscal: 20.0,
                coeff_deg_3_4_ans: 1.5,
                coeff_deg_5_6_ans: 2.0,
                coeff_deg_7_plus_ans: 2.5,
                compte_dotation: '6812',
                compte_amortissement: '',
                compte_depreciation: '29',
                base_jours_annee: 360,
                prorata_debut_mois: true,
                est_active: true
            });
        }
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        if (!editingRegle && !formData.categorie_bien) {
            setError('Veuillez sélectionner une catégorie');
            setTimeout(() => setError(null), 3000);
            return;
        }

        try {
            if (editingRegle) {
                await amortissementsService.updateRegle(editingRegle.id_regle, formData);
                setSuccess('Règle modifiée avec succès');
            } else {
                await amortissementsService.createRegle(formData);
                setSuccess('Règle créée avec succès');
            }
            setShowModal(false);
            await fetchRegles();
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            console.error('Erreur sauvegarde:', err);
            const errorMessage = formatApiError(err);
            setError(errorMessage);
            setTimeout(() => setError(null), 5000);
        }
    };

    const handleDelete = async (idRegle, categorie) => {
        if (!window.confirm(`Supprimer la règle pour "${categorie}" ?`)) {
            return;
        }

        try {
            await amortissementsService.deleteRegle(idRegle);
            setSuccess('Règle supprimée avec succès');
            await fetchRegles();
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            console.error('Erreur suppression:', err);
            const errorMessage = formatApiError(err);
            setError(errorMessage);
            setTimeout(() => setError(null), 5000);
        }
    };

    const getCoefficientLabel = (duree) => {
        if (duree <= 4) return '1.5 (3-4 ans)';
        if (duree <= 6) return '2.0 (5-6 ans)';
        return '2.5 (7+ ans)';
    };

    if (loading && regles.length === 0) {
        return (
            <div className="bg-white rounded-lg shadow p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
                <p className="mt-2 text-gray-500">Chargement des règles...</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg border border-red-200">
                    <p className="text-sm font-medium">Erreur</p>
                    <p className="text-xs">{error}</p>
                </div>
            )}
            {success && (
                <div className="bg-green-50 text-green-600 p-3 rounded-lg border border-green-200">
                    {success}
                </div>
            )}

            {/* ... reste du JSX identique ... */}
            <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="p-4 border-b bg-gray-50 flex flex-wrap gap-4 justify-between items-center">
                    <div>
                        <h3 className="text-lg font-bold">⚙️ Configuration des règles d'amortissement</h3>
                        <p className="text-sm text-gray-500 mt-1">
                            Ces règles sont conformes au SYSCOHADA révisé et à la fiscalité RDC
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={handleInitialiserDefaults}
                            className="px-3 py-1 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm"
                        >
                            📋 Initialiser règles par défaut
                        </button>
                        <button
                            onClick={() => handleOpenModal()}
                            className="px-3 py-1 bg-primary-500 text-white rounded-lg hover:bg-primary-600 text-sm"
                        >
                            + Nouvelle règle
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Catégorie</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Durée (ans)</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Taux fiscal (%)</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Coefficient</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Comptes</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Statut</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {regles.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="text-center py-8 text-gray-400">
                                        Aucune règle configurée. Cliquez sur "Initialiser règles par défaut"
                                    </td>
                                </tr>
                            ) : (
                                regles.map((regle) => (
                                    <tr key={regle.id_regle} className="hover:bg-gray-50">
                                        <td className="px-4 py-3 text-sm font-medium">
                                            <span className="capitalize">{regle.categorie_bien}</span>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-center">{regle.duree_vie_ans}</td>
                                        <td className="px-4 py-3 text-sm text-center">{regle.taux_fiscal}%</td>
                                        <td className="px-4 py-3 text-sm text-center">
                                            {getCoefficientLabel(regle.duree_vie_ans)}
                                        </td>
                                        <td className="px-4 py-3 text-sm font-mono">
                                            D: {regle.compte_dotation} / A: {regle.compte_amortissement || 'Auto'}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            {regle.est_active ? (
                                                <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">✓ Actif</span>
                                            ) : (
                                                <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">✗ Inactif</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <div className="flex gap-2 justify-center">
                                                <button
                                                    onClick={() => handleOpenModal(regle)}
                                                    className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
                                                >
                                                    Modifier
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(regle.id_regle, regle.categorie_bien)}
                                                    className="text-xs bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600"
                                                >
                                                    Supprimer
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm font-bold text-blue-700 mb-2">📐 Règles RDC / SYSCOHADA Révisé</p>
                <ul className="text-xs text-blue-600 space-y-1 list-disc list-inside ml-4">
                    <li>Amortissement linéaire: base 360 jours (12 mois × 30 jours)</li>
                    <li>Amortissement dégressif: prorata en mois complets, tout mois entamé compte</li>
                    <li>Coefficients dégressifs: 1.5 (3-4 ans), 2.0 (5-6 ans), 2.5 (7 ans et plus)</li>
                    <li>Le comptable peut modifier ces règles sans redéployer l'application</li>
                    <li>Toute modification est tracée dans l'historique</li>
                </ul>
            </div>

            {/* Modal Création/Modification - reste identique */}
            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-xl font-bold">
                                    {editingRegle ? '✏️ Modifier la règle' : '➕ Nouvelle règle d\'amortissement'}
                                </h3>
                                <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">✕</button>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                {/* ... formulaire identique ... */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie de bien *</label>
                                        <select
                                            value={formData.categorie_bien}
                                            onChange={(e) => setFormData({ ...formData, categorie_bien: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                            required
                                            disabled={editingRegle !== null}
                                        >
                                            <option value="">Sélectionner une catégorie</option>
                                            {categoriesDisponibles.map(cat => (
                                                <option key={cat} value={cat} className="capitalize">{cat}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Durée de vie (années)</label>
                                        <input
                                            type="number"
                                            step="1"
                                            value={formData.duree_vie_ans}
                                            onChange={(e) => setFormData({ ...formData, duree_vie_ans: parseInt(e.target.value) })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Taux fiscal (%)</label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={formData.taux_fiscal}
                                            onChange={(e) => setFormData({ ...formData, taux_fiscal: parseFloat(e.target.value) })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                            required
                                        />
                                        <p className="text-xs text-gray-500 mt-1">Taux linéaire fiscal (ex: 20% pour 5 ans)</p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Base jours année</label>
                                        <select
                                            value={formData.base_jours_annee}
                                            onChange={(e) => setFormData({ ...formData, base_jours_annee: parseInt(e.target.value) })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                        >
                                            <option value="360">360 jours (SYSCOHADA)</option>
                                            <option value="365">365 jours (réel)</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="border-t pt-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Coefficients dégressifs</label>
                                    <div className="grid grid-cols-3 gap-4">
                                        <div>
                                            <label className="block text-xs text-gray-500">Durée 3-4 ans</label>
                                            <input
                                                type="number"
                                                step="0.01"
                                                value={formData.coeff_deg_3_4_ans}
                                                onChange={(e) => setFormData({ ...formData, coeff_deg_3_4_ans: parseFloat(e.target.value) })}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs text-gray-500">Durée 5-6 ans</label>
                                            <input
                                                type="number"
                                                step="0.01"
                                                value={formData.coeff_deg_5_6_ans}
                                                onChange={(e) => setFormData({ ...formData, coeff_deg_5_6_ans: parseFloat(e.target.value) })}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs text-gray-500">Durée 7+ ans</label>
                                            <input
                                                type="number"
                                                step="0.01"
                                                value={formData.coeff_deg_7_plus_ans}
                                                onChange={(e) => setFormData({ ...formData, coeff_deg_7_plus_ans: parseFloat(e.target.value) })}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="border-t pt-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Comptes comptables (SYSCOHADA)</label>
                                    <div className="grid grid-cols-3 gap-4">
                                        <div>
                                            <label className="block text-xs text-gray-500">Compte de dotation</label>
                                            <input
                                                type="text"
                                                value={formData.compte_dotation}
                                                onChange={(e) => setFormData({ ...formData, compte_dotation: e.target.value })}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono"
                                            />
                                            <p className="text-xs text-gray-400 mt-1">Ex: 6812</p>
                                        </div>
                                        <div>
                                            <label className="block text-xs text-gray-500">Compte d'amortissement</label>
                                            <input
                                                type="text"
                                                value={formData.compte_amortissement}
                                                onChange={(e) => setFormData({ ...formData, compte_amortissement: e.target.value })}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono"
                                                placeholder="Auto (28xxx)"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs text-gray-500">Compte dépréciation</label>
                                            <input
                                                type="text"
                                                value={formData.compte_depreciation}
                                                onChange={(e) => setFormData({ ...formData, compte_depreciation: e.target.value })}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4 pt-4 border-t">
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={formData.prorata_debut_mois}
                                            onChange={(e) => setFormData({ ...formData, prorata_debut_mois: e.target.checked })}
                                            className="w-4 h-4"
                                        />
                                        <span className="text-sm text-gray-700">Prorata au début du mois (dégressif RDC)</span>
                                    </label>
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={formData.est_active}
                                            onChange={(e) => setFormData({ ...formData, est_active: e.target.checked })}
                                            className="w-4 h-4"
                                        />
                                        <span className="text-sm text-gray-700">Règle active</span>
                                    </label>
                                </div>

                                <div className="flex gap-3 pt-4 border-t">
                                    <button
                                        type="submit"
                                        className="flex-1 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
                                    >
                                        {editingRegle ? 'Mettre à jour' : 'Créer la règle'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowModal(false)}
                                        className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                                    >
                                        Annuler
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GestionReglesAmortissement;