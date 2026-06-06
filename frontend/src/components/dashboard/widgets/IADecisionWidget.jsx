// frontend/src/components/dashboard/widgets/IADecisionWidget.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { iaService } from '../../../services/ia';
import { ShieldExclamationIcon, ShoppingBagIcon, ArrowRightIcon } from '@heroicons/react/24/outline';

const IADecisionWidget = () => {
    const navigate = useNavigate();
    const [biensCritiques, setBiensCritiques] = useState([]);
    const [alertesPieces, setAlertesPieces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchAllData();
    }, []);

    const fetchAllData = async () => {
        try {
            setLoading(true);
            setError(null);

            // Récupérer les recommandations du parc (pour les biens)
            const parcData = await iaService.getRecommandationsParc();
            // Filtrer les biens critiques (score < 70), trier par score croissant, limiter à 3
            const critiques = parcData
                .filter(b => b.score < 70)
                .sort((a, b) => a.score - b.score)
                .slice(0, 3);
            setBiensCritiques(critiques);

            // Récupérer les alertes d'achat (pour les pièces)
            const alertesData = await iaService.getAlertesAchat();
            // Séparer les alertes par type et limiter à 3 au total (urgentes en priorité)
            const alertesUrgentes = alertesData.filter(a => a.action === 'ACHAT_URGENT');
            const alertesSurveiller = alertesData.filter(a => a.action === 'SURVEILLER');
            const topAlertes = [...alertesUrgentes, ...alertesSurveiller].slice(0, 3);
            setAlertesPieces(topAlertes);

        } catch (err) {
            console.error('Erreur chargement données IA:', err);
            setError('Erreur lors du chargement des recommandations IA.');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="bg-white rounded-xl shadow-sm border p-4 h-full flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
                    <p className="text-sm text-gray-500 mt-2">Chargement des recommandations...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-white rounded-xl shadow-sm border p-4">
                <h3 className="font-semibold text-gray-700 mb-2">🤖 Recommandations IA</h3>
                <p className="text-red-500 text-sm">{error}</p>
            </div>
        );
    }

    // Fonction pour obtenir la couleur du badge en fonction du score ou du statut
    const getStatusColor = (score, statut) => {
        if (statut) { // Pour les alertes pièces
            return statut === 'ACHAT_URGENT' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800';
        }
        // Pour les biens
        if (score < 50) return 'bg-red-100 text-red-800';
        if (score < 70) return 'bg-orange-100 text-orange-800';
        if (score < 90) return 'bg-yellow-100 text-yellow-800';
        return 'bg-green-100 text-green-800';
    };

    // Fonction pour obtenir l'icône en fonction du score ou du statut
    const getStatusIcon = (score, statut) => {
        if (statut) { // Pour les alertes pièces
            return statut === 'ACHAT_URGENT' ? '🔴' : '🟡';
        }
        // Pour les biens
        if (score < 50) return '🔴';
        if (score < 70) return '🟠';
        if (score < 90) return '🟡';
        return '🟢';
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border h-full flex flex-col">
            <div className="p-4 border-b border-gray-100">
                <div className="flex justify-between items-center">
                    <h3 className="font-semibold text-gray-700">🤖 Recommandations IA</h3>
                    <button
                        onClick={() => navigate('/ia/aide-decision')}
                        className="text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
                    >
                        Voir tout <ArrowRightIcon className="w-3 h-3" />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
                {/* Section Biens Critiques */}
                <div>
                    <h4 className="text-sm font-medium text-gray-500 mb-2 flex items-center gap-1">
                        <ShieldExclamationIcon className="w-4 h-4" /> BIENS CRITIQUES (Top 3)
                    </h4>
                    {biensCritiques.length > 0 ? (
                        <div className="space-y-3">
                            {biensCritiques.map((bien) => (
                                <div
                                    key={bien.bien_id}
                                    className="p-3 bg-gray-50 rounded-lg border border-gray-200 hover:shadow-sm transition-shadow cursor-pointer"
                                    onClick={() => navigate(`/biens/${bien.bien_id}`)}
                                >
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-lg">{getStatusIcon(bien.score)}</span>
                                                <p className="font-medium text-gray-800">{bien.bien_designation}</p>
                                            </div>
                                            <p className="text-xs text-gray-500 mt-1">Score: <span className="font-bold">{bien.score}/100</span></p>
                                            <p className="text-xs text-gray-600 mt-1">{bien.recommandation}</p>
                                        </div>
                                        <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(bien.score)}`}>
                                            {bien.statut}
                                        </span>
                                    </div>
                                    <div className="flex gap-2 mt-2">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                navigate(`/biens/${bien.bien_id}`);
                                            }}
                                            className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
                                        >
                                            Voir détail
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                navigate(`/ia/aide-decision?bien_id=${bien.bien_id}`);
                                            }}
                                            className="text-xs bg-green-500 text-white px-2 py-1 rounded hover:bg-green-600"
                                        >
                                            Planifier action
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-xs text-gray-400 italic">Aucun bien critique détecté.</p>
                    )}
                </div>

                {/* Section Alertes Stock */}
                <div>
                    <h4 className="text-sm font-medium text-gray-500 mb-2 flex items-center gap-1">
                        <ShoppingBagIcon className="w-4 h-4" /> ALERTES STOCK (Top 3)
                    </h4>
                    {alertesPieces.length > 0 ? (
                        <div className="space-y-3">
                            {alertesPieces.map((alerte) => (
                                <div
                                    key={alerte.piece_id}
                                    className="p-3 bg-gray-50 rounded-lg border border-gray-200 hover:shadow-sm transition-shadow cursor-pointer"
                                    onClick={() => navigate(`/pieces?search=${encodeURIComponent(alerte.reference)}`)}
                                >
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-lg">{getStatusIcon(null, alerte.action)}</span>
                                                <p className="font-medium text-gray-800">{alerte.designation}</p>
                                            </div>
                                            <p className="text-xs text-gray-500 mt-1">
                                                Stock actuel: <span className="font-bold">{alerte.stock_actuel}</span> | 
                                                Requis: <span className="font-bold">{alerte.quantite_recommandee}</span>
                                            </p>
                                            <p className="text-xs text-gray-600 mt-1">
                                                Estimé dans 60j: <span className="font-bold">{alerte.stock_estime_60j}</span>
                                            </p>
                                        </div>
                                        <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(null, alerte.action)}`}>
                                            {alerte.action}
                                        </span>
                                    </div>
                                    <div className="flex gap-2 mt-2">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                navigate(`/pieces?search=${encodeURIComponent(alerte.reference)}`);
                                            }}
                                            className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
                                        >
                                            Voir détail
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                navigate(`/besoins/nouveau?piece_id=${alerte.piece_id}`);
                                            }}
                                            className="text-xs bg-purple-500 text-white px-2 py-1 rounded hover:bg-purple-600"
                                        >
                                            Ajouter au besoin
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-xs text-gray-400 italic">Aucune alerte de stock urgente.</p>
                    )}
                </div>
            </div>

            {/* Message si tout est sain */}
            {biensCritiques.length === 0 && alertesPieces.length === 0 && (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-gray-50 rounded-lg">
                    <div className="text-4xl mb-2">✅</div>
                    <p className="text-green-600 text-sm font-medium">Aucune action urgente</p>
                    <p className="text-xs text-gray-400 mt-1">Tous les biens et stocks sont sains</p>
                </div>
            )}
        </div>
    );
};

export default IADecisionWidget;