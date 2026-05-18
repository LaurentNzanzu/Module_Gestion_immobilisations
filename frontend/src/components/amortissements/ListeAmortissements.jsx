import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { amortissementsService } from '../../services/amortissements';
import { formatPrice } from '../../utils/formatters';

const ListeAmortissements = ({ bienId }) => {
    const navigate = useNavigate();
    const [data, setData] = useState([]);
    const [filterAnnee, setFilterAnnee] = useState('');
    const [filterMethode, setFilterMethode] = useState('');
    const [anneesDisponibles, setAnneesDisponibles] = useState([]);
    const [statistiques, setStatistiques] = useState(null);

    useEffect(() => {
        if (bienId) {
            amortissementsService.getByBien(bienId).then(setData);
        } else {
            amortissementsService.getAll().then(setData);
            amortissementsService.getStatistics().then(setStatistiques);
        }
    }, [bienId]);

    useEffect(() => {
        if (data.length > 0) {
            const annees = [...new Set(data.map(item => item.exercice))].sort((a, b) => b - a);
            setAnneesDisponibles(annees);
        }
    }, [data]);

    const getFilteredData = () => {
        let filtered = [...data];
        if (filterAnnee) {
            filtered = filtered.filter(item => item.exercice === parseInt(filterAnnee));
        }
        if (filterMethode) {
            filtered = filtered.filter(item => item.methode === filterMethode);
        }
        return filtered;
    };

    const filteredData = getFilteredData();

    return (
        <div className="space-y-4">
            {statistiques && !bienId && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-white p-3 rounded-lg border text-center">
                        <div className="text-lg font-bold text-primary-500">{formatPrice(statistiques.total_amortissements_comptables)}</div>
                        <div className="text-xs text-gray-500">Total amortissements comptables</div>
                    </div>
                    <div className="bg-white p-3 rounded-lg border text-center">
                        <div className="text-lg font-bold text-primary-500">{formatPrice(statistiques.total_amortissements_fiscaux)}</div>
                        <div className="text-xs text-gray-500">Total amortissements fiscaux</div>
                    </div>
                    <div className="bg-white p-3 rounded-lg border text-center">
                        <div className="text-lg font-bold text-red-500">{formatPrice(statistiques.total_ecarts_a_reintegrer)}</div>
                        <div className="text-xs text-gray-500">Total écarts à réintégrer</div>
                    </div>
                    <div className="bg-white p-3 rounded-lg border text-center">
                        <div className="text-lg font-bold text-green-500">{formatPrice(statistiques.economie_impot_annuelle)}</div>
                        <div className="text-xs text-gray-500">Économie d'impôt</div>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="p-4 border-b bg-gray-50 flex flex-wrap gap-4 justify-between items-center">
                    <h3 className="text-lg font-bold">Historique des amortissements</h3>
                    <div className="flex gap-2">
                        {anneesDisponibles.length > 0 && (
                            <select
                                value={filterAnnee}
                                onChange={(e) => setFilterAnnee(e.target.value)}
                                className="px-3 py-1 border rounded-lg text-sm"
                            >
                                <option value="">Toutes années</option>
                                {anneesDisponibles.map(annee => (
                                    <option key={annee} value={annee}>{annee}</option>
                                ))}
                            </select>
                        )}
                        <select
                            value={filterMethode}
                            onChange={(e) => setFilterMethode(e.target.value)}
                            className="px-3 py-1 border rounded-lg text-sm"
                        >
                            <option value="">Toutes méthodes</option>
                            <option value="LINEAIRE">Linéaire</option>
                            <option value="DEGRESSIF">Dégressif</option>
                            <option value="UNITE_PRODUCTION">Unités production</option>
                            <option value="COMPOSANTS">Composants</option>
                            <option value="SPECIFIQUE_OKAPI">OKAPI spécifique</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Exercice</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Méthode</th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Amortissement comptable</th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Amortissement fiscal</th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Écart à réintégrer</th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">VNC comptable</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredData.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="text-center py-8 text-gray-400">Aucun amortissement enregistré</td>
                                </tr>
                            ) : (
                                filteredData.map((item) => (
                                    <tr key={item.id_amortissement} className="hover:bg-gray-50">
                                        <td className="px-4 py-3 text-sm">{item.exercice}</td>
                                        <td className="px-4 py-3 text-sm font-mono text-gray-500">{item.methode}</td>
                                        <td className="px-4 py-3 text-sm text-right font-medium text-green-600">{formatPrice(item.annuite_comptable)}</td>
                                        <td className="px-4 py-3 text-sm text-right text-gray-600">{formatPrice(item.annuite_fiscale)}</td>
                                        <td className="px-4 py-3 text-sm text-right font-medium text-red-600">{formatPrice(item.ecart_a_reintegrer)}</td>
                                        <td className="px-4 py-3 text-sm text-right">{formatPrice(item.valeur_nette_comptable)}</td>
                                        <td className="px-4 py-3 text-center">
                                           <button
                                                onClick={() => navigate(`/amortissements/fiche/${item.id_bien}`)}
                                                className="text-blue-500 hover:text-blue-700 text-sm"
                                                >
                                                    Voir plan
                                            </button>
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

export default ListeAmortissements;