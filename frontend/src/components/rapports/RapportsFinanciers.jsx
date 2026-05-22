// frontend/src/components/rapports/RapportsFinanciers.jsx
import React, { useState, useEffect } from 'react';
import { getRapportFinancier } from '../../services/rapports';
import ExportRapport from './ExportRapport';
import { formatNumber } from '../../utils/formatters';

const RapportsFinanciers = () => {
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
            const result = await getRapportFinancier(dateDebut, dateFin);
            setData(result);
        } catch (err) {
            console.error('Erreur chargement rapport financier:', err);
            setError(err.response?.data?.detail || 'Erreur lors du chargement des données');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [dateDebut, dateFin]);

    const CardSynthese = ({ title, value, color, icon }) => (
        <div className={`bg-white rounded-lg shadow-sm border-l-4 ${color} p-4`}>
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm text-gray-500">{title}</p>
                    <p className="text-2xl font-bold">{value}</p>
                </div>
                <div className="text-3xl">{icon}</div>
            </div>
        </div>
    );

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
                <h1 className="text-2xl font-bold">💰 Rapport Financier</h1>
                <p className="text-sm text-gray-500 mt-1">
                    Analyse financière des biens, pannes, maintenances et amortissements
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
                typeRapport="financier"
                dateDebut={dateDebut}
                dateFin={dateFin}
            />

            {error ? (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
                    {error}
                </div>
            ) : data ? (
                <>
                    {/* Période */}
                    <div className="bg-gray-50 rounded-lg p-3 text-center text-sm text-gray-600">
                        Période du <strong>{data.periode.debut}</strong> au <strong>{data.periode.fin}</strong>
                    </div>

                    {/* Cartes de synthèse */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <CardSynthese
                            title="Valeur du patrimoine"
                            value={`${formatNumber(data.synthese.valeur_acquisition_totale)} FCFA`}
                            color="border-blue-500"
                            icon="🏦"
                        />
                        <CardSynthese
                            title="Coût des pannes"
                            value={`${formatNumber(data.synthese.cout_pannes_total)} FCFA`}
                            color="border-red-500"
                            icon="🔧"
                        />
                        <CardSynthese
                            title="Coût des maintenances"
                            value={`${formatNumber(data.synthese.cout_maintenances_total)} FCFA`}
                            color="border-orange-500"
                            icon="🛠️"
                        />
                        <CardSynthese
                            title="Dotations amortissements"
                            value={`${formatNumber(data.synthese.dotation_amortissements_total)} FCFA`}
                            color="border-green-500"
                            icon="📊"
                        />
                    </div>

                    {/* Détail des biens */}
                    <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
                        <div className="px-4 py-3 bg-gray-50 border-b">
                            <h2 className="font-semibold">📦 Liste des biens ({data.nombre_biens})</h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">ID</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">QR Code</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Date acq.</th>
                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Prix</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">État</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Localisation</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Type</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {data.details_biens.slice(0, 20).map((bien) => (
                                        <tr key={bien.id} className="hover:bg-gray-50">
                                            <td className="px-4 py-3 text-sm">{bien.id}</td>
                                            <td className="px-4 py-3 text-sm font-mono">{bien.qr_code}</td>
                                            <td className="px-4 py-3 text-sm">{bien.date_acquisition}</td>
                                            <td className="px-4 py-3 text-sm text-right">{formatNumber(bien.prix_acquisition)}</td>
                                            <td className="px-4 py-3 text-sm">
                                                <span className={`px-2 py-1 rounded-full text-xs ${
                                                    bien.etat === 'NEUF' ? 'bg-green-100 text-green-700' :
                                                    bien.etat === 'BON' ? 'bg-blue-100 text-blue-700' :
                                                    bien.etat === 'PANNE' ? 'bg-red-100 text-red-700' :
                                                    'bg-gray-100 text-gray-700'
                                                }`}>
                                                    {bien.etat}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-sm">{bien.localisation || '-'}</td>
                                            <td className="px-4 py-3 text-sm">{bien.type || '-'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {data.nombre_biens > 20 && (
                                <div className="px-4 py-2 text-center text-sm text-gray-500 border-t">
                                    +{data.nombre_biens - 20} autres biens
                                </div>
                            )}
                        </div>
                    </div>
                </>
            ) : null}
        </div>
    );
};

export default RapportsFinanciers;