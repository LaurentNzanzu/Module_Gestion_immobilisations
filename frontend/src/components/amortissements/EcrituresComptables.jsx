import React, { useState, useEffect } from 'react';
import { ecrituresService } from '../../services/ecritures_comptables';
import { formatPrice, formatDate } from '../../utils/formatters';

const EcrituresComptables = ({ bienId }) => {
    const [ecritures, setEcritures] = useState([]);
    const [filterValidee, setFilterValidee] = useState('all');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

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
            setEcritures(data);
        } catch (err) {
            console.error('Erreur chargement écritures:', err);
            setError('Impossible de charger les écritures');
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
            setError(err.response?.data?.detail || 'Erreur lors de la validation');
            setTimeout(() => setError(null), 3000);
        }
    };

    const getFilteredEcritures = () => {
        if (filterValidee === 'all') return ecritures;
        if (filterValidee === 'validees') return ecritures.filter(e => e.validee);
        if (filterValidee === 'non_validees') return ecritures.filter(e => !e.validee);
        return ecritures;
    };

    const filteredEcritures = getFilteredEcritures();

    if (loading) {
        return (
            <div className="bg-white rounded-lg shadow p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
                <p className="mt-2 text-gray-500">Chargement des écritures...</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg border border-red-200">
                    {error}
                </div>
            )}
            {success && (
                <div className="bg-green-50 text-green-600 p-3 rounded-lg border border-green-200">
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
                            value={filterValidee}
                            onChange={(e) => setFilterValidee(e.target.value)}
                            className="px-3 py-1 border rounded-lg text-sm"
                        >
                            <option value="all">Toutes</option>
                            <option value="validees">Validées</option>
                            <option value="non_validees">Non validées</option>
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
                                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Statut</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredEcritures.length === 0 ? (
                                <tr>
                                    <td colSpan={bienId ? 7 : 8} className="text-center py-8 text-gray-400">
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
                                        <td className="px-4 py-3 text-sm text-right font-medium">{formatPrice(e.montant)}</td>
                                        <td className="px-4 py-3 text-center">
                                            {e.validee ? (
                                                <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">✅ Validée</span>
                                            ) : (
                                                <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">⏳ En attente</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            {!e.validee && (
                                                <button
                                                    onClick={() => handleValider(e.id_ecriture)}
                                                    className="text-xs bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600"
                                                >
                                                    Valider
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default EcrituresComptables;