import React, { useState, useEffect } from 'react';
import { getRapportAmortissements } from '../../services/rapports';
import ExportRapport from './ExportRapport';

const RapportsAmortissements = () => {
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState(null);
    const [annee, setAnnee] = useState(() => new Date().getFullYear());
    const [error, setError] = useState(null);

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await getRapportAmortissements(annee);
            setData(result);
        } catch (err) {
            console.error('Erreur chargement rapport amortissements:', err);
            setError(err.response?.data?.detail || 'Erreur lors du chargement des données');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [annee]);

    const getMethodeLabel = (methode) => {
        const labels = {
            'LINEAIRE': 'Linéaire',
            'DEGRESSIF': 'Dégressif',
            'DECLINANT': 'Déclinant',
            'COMPOSANTS': 'Par composants'
        };
        return labels[methode] || methode;
    };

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
                <h1 className="text-2xl font-bold">📊 Rapport des Amortissements</h1>
                <p className="text-sm text-gray-500 mt-1">
                    Suivi des dotations aux amortissements et valeurs comptables
                </p>
            </div>

            {/* Filtres */}
            <div className="bg-white rounded-lg shadow-sm border p-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Année</label>
                        <select
                            value={annee}
                            onChange={(e) => setAnnee(parseInt(e.target.value))}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                            {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i).map(y => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>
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
                typeRapport="amortissements"
                annee={annee}
            />

            {error ? (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
                    {error}
                </div>
            ) : data ? (
                <>
                    {/* Cartes synthèse */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white rounded-lg shadow-sm border p-4">
                            <p className="text-sm text-gray-500">Année d'exercice</p>
                            <p className="text-2xl font-bold">{data.annee}</p>
                        </div>
                        <div className="bg-white rounded-lg shadow-sm border p-4">
                            <p className="text-sm text-gray-500">Total des dotations</p>
                            <p className="text-2xl font-bold text-green-600">{data.total_dotations.toLocaleString()} FCFA</p>
                        </div>
                        <div className="bg-white rounded-lg shadow-sm border p-4">
                            <p className="text-sm text-gray-500">Biens amortis</p>
                            <p className="text-2xl font-bold">{data.nombre_biens_amortis}</p>
                        </div>
                    </div>

                    {/* Tableau détaillé */}
                    <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
                        <div className="px-4 py-3 bg-gray-50 border-b">
                            <h2 className="font-semibold">📋 Détail des amortissements</h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Bien ID</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">QR Code</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Type</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Méthode</th>
                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Valeur origine</th>
                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Valeur résiduelle</th>
                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Dotation</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {data.details.map((amort) => (
                                        <tr key={amort.id_amortissement} className="hover:bg-gray-50">
                                            <td className="px-4 py-3 text-sm">{amort.bien_id}</td>
                                            <td className="px-4 py-3 text-sm font-mono">{amort.qr_code}</td>
                                            <td className="px-4 py-3 text-sm">
                                                <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs">
                                                    {amort.type_bien}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-sm">{getMethodeLabel(amort.methode)}</td>
                                            <td className="px-4 py-3 text-right text-sm">{amort.valeur_origine.toLocaleString()} FCFA</td>
                                            <td className="px-4 py-3 text-right text-sm">{amort.valeur_residuelle.toLocaleString()} FCFA</td>
                                            <td className="px-4 py-3 text-right text-sm font-medium text-green-600">
                                                {amort.annuite.toLocaleString()} FCFA
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot className="bg-gray-50 border-t">
                                    <tr className="font-bold">
                                        <td colSpan="6" className="px-4 py-3 text-right text-sm">TOTAL :</td>
                                        <td className="px-4 py-3 text-right text-sm text-green-600">
                                            {data.total_dotations.toLocaleString()} FCFA
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>

                    {/* Si aucun bien amorti */}
                    {data.nombre_biens_amortis === 0 && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8 text-center">
                            <svg className="h-12 w-12 text-yellow-500 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <h3 className="text-lg font-medium text-yellow-800">Aucun bien amorti</h3>
                            <p className="text-yellow-600 mt-1">Aucun amortissement n'a été calculé pour l'année {annee}.</p>
                        </div>
                    )}
                </>
            ) : null}
        </div>
    );
};

export default RapportsAmortissements;