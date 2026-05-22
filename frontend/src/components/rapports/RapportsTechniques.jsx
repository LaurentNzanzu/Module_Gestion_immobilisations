// frontend/src/components/rapports/RapportsTechniques.jsx
import React, { useState, useEffect } from 'react';
import { getRapportTechnique } from '../../services/rapports';
import ExportRapport from './ExportRapport';

const RapportsTechniques = () => {
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState(null);
    const [dateDebut, setDateDebut] = useState(() => {
        const date = new Date();
        date.setMonth(date.getMonth() - 1);
        return date.toISOString().split('T')[0];
    });
    const [dateFin, setDateFin] = useState(() => new Date().toISOString().split('T')[0]);
    const [error, setError] = useState(null);

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await getRapportTechnique(dateDebut, dateFin);
            setData(result);
        } catch (err) {
            console.error('Erreur chargement rapport technique:', err);
            setError(err.response?.data?.detail || 'Erreur lors du chargement des données');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [dateDebut, dateFin]);

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-2 text-gray-600">Chargement du rapport...</span>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* En-tête */}
            <div>
                <h1 className="text-2xl font-bold">🔧 Rapport Technique</h1>
                <p className="text-sm text-gray-500 mt-1">
                    Analyse des pannes, maintenances et état du parc
                </p>
            </div>

            {/* Filtres */}
            <div className="bg-white rounded-lg shadow-sm border p-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date début</label>
                        <input
                            type="date"
                            value={dateDebut}
                            onChange={(e) => setDateDebut(e.target.value)}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date fin</label>
                        <input
                            type="date"
                            value={dateFin}
                            onChange={(e) => setDateFin(e.target.value)}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <div className="flex items-end">
                        <button
                            onClick={fetchData}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                            Actualiser
                        </button>
                    </div>
                </div>
            </div>

            {/* Export */}
            <ExportRapport
                typeRapport="technique"
                dateDebut={dateDebut}
                dateFin={dateFin}
            />

            {error ? (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
                    {error}
                </div>
            ) : data ? (
                <>
                    {/* Cartes synthèse */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white rounded-lg shadow-sm border p-4">
                            <p className="text-sm text-gray-500">Total biens</p>
                            <p className="text-2xl font-bold">{data.synthese.total_biens}</p>
                            <p className="text-xs text-green-600">Taux occupation: {data.synthese.taux_occupation}%</p>
                        </div>
                        <div className="bg-white rounded-lg shadow-sm border p-4">
                            <p className="text-sm text-gray-500">Pannes</p>
                            <p className="text-2xl font-bold">{data.synthese.total_pannes}</p>
                            <p className="text-xs text-orange-600">sur la période</p>
                        </div>
                        <div className="bg-white rounded-lg shadow-sm border p-4">
                            <p className="text-sm text-gray-500">Maintenances</p>
                            <p className="text-2xl font-bold">{data.synthese.total_maintenances}</p>
                            <p className="text-xs text-blue-600">Taux résolution: {data.synthese.taux_resolution_maintenances}%</p>
                        </div>
                        <div className="bg-white rounded-lg shadow-sm border p-4">
                            <p className="text-sm text-gray-500">Biens actifs</p>
                            <p className="text-2xl font-bold">{data.synthese.biens_actifs}</p>
                            <p className="text-xs text-red-600">Réformés: {data.synthese.biens_reformes}</p>
                        </div>
                    </div>

                    {/* Répartition par état */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-white rounded-lg shadow-sm border p-4">
                            <h2 className="font-semibold mb-3">📊 Répartition par état</h2>
                            <div className="space-y-2">
                                {Object.entries(data.repartition_etats).map(([etat, count]) => (
                                    <div key={etat} className="flex items-center justify-between">
                                        <span className="text-sm">{etat}</span>
                                        <div className="flex items-center gap-2">
                                            <div className="w-32 bg-gray-200 rounded-full h-2">
                                                <div 
                                                    className="bg-blue-600 h-2 rounded-full" 
                                                    style={{ width: `${(count / data.synthese.total_biens) * 100}%` }}
                                                ></div>
                                            </div>
                                            <span className="text-sm font-medium">{count}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="bg-white rounded-lg shadow-sm border p-4">
                            <h2 className="font-semibold mb-3">🔍 Pannes par type</h2>
                            <div className="space-y-2">
                                {Object.entries(data.pannes_par_type).map(([type, count]) => (
                                    <div key={type} className="flex items-center justify-between">
                                        <span className="text-sm">{type}</span>
                                        <div className="flex items-center gap-2">
                                            <div className="w-32 bg-gray-200 rounded-full h-2">
                                                <div 
                                                    className="bg-red-600 h-2 rounded-full" 
                                                    style={{ width: `${(count / data.synthese.total_pannes) * 100}%` }}
                                                ></div>
                                            </div>
                                            <span className="text-sm font-medium">{count}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Top biens en panne */}
                    {data.top_biens_pannes.length > 0 && (
                        <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
                            <div className="px-4 py-3 bg-gray-50 border-b">
                                <h2 className="font-semibold">🏆 Top 5 biens les plus en panne</h2>
                            </div>
                            <table className="w-full">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Bien ID</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">QR Code</th>
                                        <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Nombre de pannes</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {data.top_biens_pannes.map((bien) => (
                                        <tr key={bien.bien_id} className="hover:bg-gray-50">
                                            <td className="px-4 py-3 text-sm">{bien.bien_id}</td>
                                            <td className="px-4 py-3 text-sm font-mono">{bien.qr_code}</td>
                                            <td className="px-4 py-3 text-center">
                                                <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">
                                                    {bien.nb_pannes}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Maintenances */}
                    <div className="bg-white rounded-lg shadow-sm border p-4">
                        <h2 className="font-semibold mb-3">🛠️ Maintenances</h2>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="text-center p-3 bg-green-50 rounded-lg">
                                <p className="text-2xl font-bold text-green-700">{data.maintenances.preventives}</p>
                                <p className="text-sm text-gray-600">Préventives</p>
                            </div>
                            <div className="text-center p-3 bg-orange-50 rounded-lg">
                                <p className="text-2xl font-bold text-orange-700">{data.maintenances.correctives}</p>
                                <p className="text-sm text-gray-600">Correctives</p>
                            </div>
                        </div>
                    </div>
                </>
            ) : null}
        </div>
    );
};

export default RapportsTechniques;