import React, { useState, useEffect } from 'react';
import { ecrituresService } from '../../services/ecritures_comptables';
import { formatPrice, formatDate } from '../../utils/formatters';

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

const EcrituresComptables = ({ bienId }) => {
    const [ecritures, setEcritures] = useState([]);
    const [filterStatut, setFilterStatut] = useState('all');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const [selectedEcriture, setSelectedEcriture] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [ajustementMontant, setAjustementMontant] = useState('');
    const [motifAjustement, setMotifAjustement] = useState('');
    const [detailsCalcul, setDetailsCalcul] = useState(null);

    const fetchEcritures = async () => {
        try {
            setLoading(true);
            let data;
            if (bienId) {
                const allData = await ecrituresService.getAll({ limit: 500 });
                data = allData.filter(e => e.id_bien === parseInt(bienId));
            } else {
                data = await ecrituresService.getAll();
            }
            setEcritures(data || []);
        } catch (err) {
            console.error('Erreur chargement écritures:', err);
            if (err.response?.status === 500) {
                setError('Erreur serveur. Veuillez contacter l\'administrateur.');
            } else if (err.code === 'ERR_NETWORK') {
                setError('Impossible de se connecter au serveur. Vérifiez que le backend est en cours d\'exécution.');
            } else {
                setError('Impossible de charger les écritures');
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEcritures();
    }, [bienId]);

    const handleValider = async (id) => {
        try {
            await ecrituresService.valider(id);
            setSuccess('Écriture validée avec succès');
            fetchEcritures();
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            console.error('Erreur validation:', err);
            const errorMessage = formatApiError(err);
            setError(errorMessage);
            setTimeout(() => setError(null), 5000);
        }
    };

    const handleModifierMontant = async (id) => {
        if (!ajustementMontant || parseFloat(ajustementMontant) <= 0) {
            setError('Veuillez saisir un montant valide');
            setTimeout(() => setError(null), 3000);
            return;
        }
        if (!motifAjustement.trim()) {
            setError('Veuillez saisir un motif pour l\'ajustement');
            setTimeout(() => setError(null), 3000);
            return;
        }

        try {
            await ecrituresService.modifierMontant(id, parseFloat(ajustementMontant), motifAjustement);
            setSuccess('Montant ajusté avec succès');
            setShowModal(false);
            setSelectedEcriture(null);
            setAjustementMontant('');
            setMotifAjustement('');
            fetchEcritures();
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            console.error('Erreur ajustement:', err);
            const errorMessage = formatApiError(err);
            setError(errorMessage);
            setTimeout(() => setError(null), 5000);
        }
    };

    const handleVoirDetails = (ecriture) => {
        setSelectedEcriture(ecriture);
        setAjustementMontant(ecriture.montant.toString());
        
        let details = '';
        
        if (ecriture.montant_original && ecriture.montant_original !== ecriture.montant) {
            details += `💰 Montant original calculé: ${formatPrice(ecriture.montant_original)}\n`;
            details += `✏️ Montant ajusté: ${formatPrice(ecriture.montant)}\n`;
            if (ecriture.motif_modification) {
                details += `📝 Motif de l'ajustement: ${ecriture.motif_modification}\n`;
            }
            if (ecriture.date_modification) {
                details += `📅 Date modification: ${formatDate(ecriture.date_modification)}\n`;
            }
        } else {
            details += `💰 Montant: ${formatPrice(ecriture.montant)}\n`;
            details += `✅ Montant original (non modifié)\n`;
        }
        
        if (ecriture.details_calcul) {
            try {
                if (typeof ecriture.details_calcul === 'object') {
                    details += `\n📐 Détail du calcul:\n`;
                    details += `   • Base amortissable: ${formatPrice(ecriture.details_calcul.base || 0)}\n`;
                    details += `   • Taux: ${ecriture.details_calcul.taux || 0}%\n`;
                    details += `   • Méthode: ${ecriture.details_calcul.methode || '-'}\n`;
                    if (ecriture.details_calcul.prorata_jours) {
                        details += `   • Prorata jours: ${ecriture.details_calcul.prorata_jours} jours (base 360)\n`;
                    }
                    if (ecriture.details_calcul.prorata_mois) {
                        details += `   • Prorata mois: ${ecriture.details_calcul.prorata_mois} mois\n`;
                    }
                    if (ecriture.details_calcul.coefficient) {
                        details += `   • Coefficient dégressif: ${ecriture.details_calcul.coefficient}\n`;
                    }
                } else if (typeof ecriture.details_calcul === 'string' && ecriture.details_calcul.startsWith('{')) {
                    try {
                        const parsed = JSON.parse(ecriture.details_calcul);
                        details += `\n📐 Détail du calcul:\n`;
                        details += `   • Base: ${formatPrice(parsed.base || 0)}\n`;
                        details += `   • Taux: ${parsed.taux || 0}%\n`;
                        details += `   • Méthode: ${parsed.methode || '-'}\n`;
                        if (parsed.prorata_jours) {
                            details += `   • Prorata jours: ${parsed.prorata_jours} jours\n`;
                        }
                    } catch {
                        details += `\n📐 Détail du calcul: ${ecriture.details_calcul}\n`;
                    }
                } else {
                    details += `\n📐 Détail du calcul: ${ecriture.details_calcul}\n`;
                }
            } catch (err) {
                details += `\n📐 Détail du calcul: ${ecriture.details_calcul}\n`;
            }
        }
        
        setDetailsCalcul(details);
        setShowModal(true);
    };

    const getStatutBadge = (statut, validee) => {
        if (validee) {
            return <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">✅ Validée</span>;
        }
        if (statut === 'MODIFIEE') {
            return <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">✏️ Modifiée</span>;
        }
        return <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">⏳ Brouillon</span>;
    };

    const getFilteredEcritures = () => {
        if (filterStatut === 'all') return ecritures;
        if (filterStatut === 'validees') return ecritures.filter(e => e.validee);
        if (filterStatut === 'non_validees') return ecritures.filter(e => !e.validee);
        if (filterStatut === 'modifiees') return ecritures.filter(e => e.statut === 'MODIFIEE');
        return ecritures;
    };

    const filteredEcritures = getFilteredEcritures();

    if (loading) {
        return <div className="bg-white rounded-lg shadow p-8 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div><p className="mt-2 text-gray-500">Chargement des écritures...</p></div>;
    }

    return (
        <div className="space-y-4">
            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 border border-red-200">
                    <p className="text-sm font-medium">Erreur</p>
                    <p className="text-xs">{error}</p>
                </div>
            )}
            {success && (
                <div className="bg-green-50 text-green-600 p-3 rounded-lg mb-4 border border-green-200">
                    {success}
                </div>
            )}

            <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="p-4 border-b bg-gray-50 flex flex-wrap gap-4 justify-between items-center">
                    <h3 className="text-lg font-bold">
                        {bienId ? 'Écritures comptables du bien' : 'Écritures comptables'}
                    </h3>
                    <div className="flex gap-2">
                        <select
                            value={filterStatut}
                            onChange={(e) => setFilterStatut(e.target.value)}
                            className="px-3 py-1 border rounded-lg text-sm"
                        >
                            <option value="all">Toutes</option>
                            <option value="validees">Validées</option>
                            <option value="non_validees">Non validées</option>
                            <option value="modifiees">Modifiées</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Date</th>
                                {!bienId && <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Bien</th>}
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Libellé</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Type</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Comptes</th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Montant</th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Montant original</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Statut</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredEcritures.length === 0 ? (
                                <tr>
                                    <td colSpan={bienId ? 8 : 9} className="text-center py-8 text-gray-400">
                                        Aucune écriture trouvée
                                    </td>
                                </tr>
                            ) : (
                                filteredEcritures.map((e) => (
                                    <tr key={e.id_ecriture} className="hover:bg-gray-50">
                                        <td className="px-4 py-3 text-sm">{formatDate(e.date_ecriture)}</td>
                                        {!bienId && (
                                            <td className="px-4 py-3 text-sm">
                                                {e.bien_designation || `Bien #${e.id_bien}`}
                                            </td>
                                        )}
                                        <td className="px-4 py-3 text-sm">{e.libelle || '-'}</td>
                                        <td className="px-4 py-3 text-sm font-mono text-gray-500">{e.type_operation}</td>
                                        <td className="px-4 py-3 text-sm font-mono">{e.compte_debit} / {e.compte_credit}</td>
                                        <td className="px-4 py-3 text-sm text-right font-medium text-primary-600">
                                            {formatPrice(e.montant)}
                                            {e.montant !== e.montant_original && (
                                                <span className="text-xs text-orange-500 ml-1">(ajusté)</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-right text-gray-400">
                                            {e.montant_original ? formatPrice(e.montant_original) : '-'}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            {getStatutBadge(e.statut, e.validee)}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <div className="flex gap-2 justify-center">
                                                <button
                                                    onClick={() => handleVoirDetails(e)}
                                                    className="text-xs bg-gray-500 text-white px-2 py-1 rounded hover:bg-gray-600"
                                                >
                                                    Détails
                                                </button>
                                                {!e.validee && (
                                                    <button
                                                        onClick={() => handleValider(e.id_ecriture)}
                                                        className="text-xs bg-green-500 text-white px-2 py-1 rounded hover:bg-green-600"
                                                    >
                                                        Valider
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {showModal && selectedEcriture && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-xl font-bold">Détails de l'écriture</h3>
                                <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">✕</button>
                            </div>

                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4 p-3 bg-gray-50 rounded-lg">
                                    <div>
                                        <p className="text-xs text-gray-500">ID Écriture</p>
                                        <p className="font-medium">{selectedEcriture.id_ecriture}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500">Date</p>
                                        <p className="font-medium">{formatDate(selectedEcriture.date_ecriture)}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500">Type</p>
                                        <p className="font-medium">{selectedEcriture.type_operation}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500">Comptes</p>
                                        <p className="font-mono">{selectedEcriture.compte_debit} / {selectedEcriture.compte_credit}</p>
                                    </div>
                                </div>

                                {detailsCalcul && (
                                    <div className="p-3 bg-blue-50 rounded-lg">
                                        <p className="text-sm font-bold text-blue-700 mb-2">📐 Détail du calcul</p>
                                        <pre className="text-xs text-blue-600 whitespace-pre-wrap font-mono">{detailsCalcul}</pre>
                                    </div>
                                )}

                                <div className="border-t pt-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Montant (FCFA)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={ajustementMontant}
                                        onChange={(e) => setAjustementMontant(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                        disabled={selectedEcriture.validee}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Motif (si ajustement)</label>
                                    <textarea
                                        value={motifAjustement}
                                        onChange={(e) => setMotifAjustement(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                        rows="2"
                                        placeholder="Raison de l'ajustement manuel..."
                                        disabled={selectedEcriture.validee}
                                    />
                                </div>

                                <div className="flex gap-3 pt-4">
                                    {!selectedEcriture.validee && (
                                        <>
                                            <button
                                                onClick={() => handleModifierMontant(selectedEcriture.id_ecriture)}
                                                className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600"
                                            >
                                                Ajuster le montant
                                            </button>
                                            <button
                                                onClick={() => handleValider(selectedEcriture.id_ecriture)}
                                                className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
                                            >
                                                Valider directement
                                            </button>
                                        </>
                                    )}
                                    <button
                                        onClick={() => setShowModal(false)}
                                        className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                                    >
                                        Fermer
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EcrituresComptables;