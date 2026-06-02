// frontend/src/components/ia/AideDecision.jsx
import React, { useState, useEffect } from 'react';
import { iaService } from '../../services/ia';
import { ShieldCheckIcon, ClockIcon, ShoppingBagIcon, ArrowsPointingOutIcon } from '@heroicons/react/24/outline';

const AideDecision = () => {
    const [donnees, setDonnees] = useState({});
    const [activeTab, setActiveTab] = useState('health');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDonnees();
    }, []);

    const fetchDonnees = async () => {
        try {
            setLoading(true);
            const [parc, alertesAchat] = await Promise.all([
                iaService.getRecommandationsParc(),
                iaService.getAlertesAchat()
            ]);
            setDonnees({ parc, alertesAchat });
        } catch (err) {
            console.error('Erreur chargement données IA:', err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="text-center py-12">Chargement des analyses IA...</div>;

    const { parc = [], alertesAchat = [] } = donnees;

    const biensCritiques = parc.filter(b => b.statut === 'URGENT' || b.statut === 'CRITIQUE');
    const biensSurveilles = parc.filter(b => b.statut === 'SURVEILLE');

    return (
        <div className="max-w-6xl mx-auto p-6">
            <h1 className="text-2xl font-bold text-gray-800 mb-6">🤖 OKAPI VISION - Aide à la Décision</h1>

            {/* Onglets */}
            <div className="flex border-b mb-6">
                <button
                    onClick={() => setActiveTab('health')}
                    className={`px-4 py-2 font-medium ${activeTab === 'health' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <ShieldCheckIcon className="w-4 h-4 inline mr-1" /> Santé du Parc
                </button>
                <button
                    onClick={() => setActiveTab('achat')}
                    className={`px-4 py-2 font-medium ${activeTab === 'achat' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <ShoppingBagIcon className="w-4 h-4 inline mr-1" /> Achat de Pièces
                </button>
            </div>

            {activeTab === 'health' && (
                <div className="space-y-6">
                    {/* Résumé */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                            <h3 className="font-bold text-red-700">Urgents ({biensCritiques.filter(b => b.statut === 'URGENT').length})</h3>
                            <p className="text-2xl font-bold text-red-600">{biensCritiques.filter(b => b.statut === 'URGENT').length}</p>
                        </div>
                        <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                            <h3 className="font-bold text-orange-700">Critiques ({biensCritiques.filter(b => b.statut === 'CRITIQUE').length})</h3>
                            <p className="text-2xl font-bold text-orange-600">{biensCritiques.filter(b => b.statut === 'CRITIQUE').length}</p>
                        </div>
                        <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                            <h3 className="font-bold text-yellow-700">Surveillés ({biensSurveilles.length})</h3>
                            <p className="text-2xl font-bold text-yellow-600">{biensSurveilles.length}</p>
                        </div>
                    </div>

                    {/* Liste des biens critiques */}
                    <div className="bg-white rounded-xl shadow overflow-hidden">
                        <div className="px-6 py-3 bg-gray-50 border-b">
                            <h2 className="font-semibold text-gray-700">Biens critiques</h2>
                        </div>
                        <div className="divide-y">
                            {biensCritiques.length === 0 ? (
                                <p className="text-center py-8 text-gray-500">Aucun bien critique détecté.</p>
                            ) : (
                                biensCritiques.map(b => (
                                    <div key={b.bien_id} className="p-4 hover:bg-gray-50">
                                        <div className="flex justify-between items-center">
                                            <div>
                                                <p className="font-medium">{b.bien_designation}</p>
                                                <div className="flex items-center gap-4 mt-1 text-sm">
                                                    <span className={`px-2 py-0.5 rounded-full text-xs ${
                                                        b.statut === 'URGENT' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'
                                                    }`}>
                                                        {b.statut}
                                                    </span>
                                                    <span>Score: <span className="font-bold">{b.score}</span>/100</span>
                                                    <span>VNC: {b.vnc.toLocaleString('fr-FR')} FCFA</span>
                                                </div>
                                            </div>
                                            <button className="text-blue-500 hover:text-blue-700 text-sm">
                                                Voir détails
                                            </button>
                                        </div>
                                        <p className="text-xs text-gray-500 mt-2">{b.recommandation}</p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'achat' && (
                <div className="bg-white rounded-xl shadow overflow-hidden">
                    <div className="px-6 py-3 bg-gray-50 border-b">
                        <h2 className="font-semibold text-gray-700">Alertes d'achat de pièces</h2>
                    </div>
                    <div className="divide-y">
                        {alertesAchat.length === 0 ? (
                            <p className="text-center py-8 text-gray-500">Aucune alerte d'achat urgente.</p>
                        ) : (
                            alertesAchat.map((a, index) => (
                                <div key={index} className="p-4 hover:bg-gray-50">
                                    <div className="flex justify-between items-center">
                                        <div>
                                            <p className="font-medium">{a.designation} ({a.reference})</p>
                                            <div className="flex items-center gap-4 mt-1 text-sm">
                                                <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs">{a.action}</span>
                                                <span>Stock actuel: {a.stock_actuel}</span>
                                                <span>Estimé dans 60j: {a.stock_estime_60j}</span>
                                            </div>
                                        </div>
                                        <button className="text-blue-500 hover:text-blue-700 text-sm">
                                            Commander
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default AideDecision;