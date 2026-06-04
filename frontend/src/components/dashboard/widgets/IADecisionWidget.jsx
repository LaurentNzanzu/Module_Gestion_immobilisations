// frontend/src/components/dashboard/widgets/IADecisionWidget.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { iaService } from '../../../services/ia';

const IADecisionWidget = () => {
    const navigate = useNavigate();
    const [biensCritiques, setBiensCritiques] = useState([]);
    const [alertesPieces, setAlertesPieces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [recommandations, alertes] = await Promise.all([
                iaService.getRecommandationsParc(),
                iaService.getAlertesAchat()
            ]);
            const critiques = recommandations.filter(b => b.score < 70);
            critiques.sort((a, b) => a.score - b.score);
            setBiensCritiques(critiques.slice(0, 5));
            setAlertesPieces(alertes);
            setError(null);
        } catch (err) {
            console.error('Erreur chargement données IA:', err);
            setError('Impossible de charger les recommandations');
        } finally {
            setLoading(false);
        }
    };

    const getScoreColor = (score) => {
        if (score >= 90) return 'bg-green-100 text-green-700';
        if (score >= 70) return 'bg-yellow-100 text-yellow-700';
        if (score >= 50) return 'bg-orange-100 text-orange-700';
        return 'bg-red-100 text-red-700';
    };

    const getScoreIcon = (score) => {
        if (score >= 90) return '🟢';
        if (score >= 70) return '🟡';
        if (score >= 50) return '🟠';
        return '🔴';
    };

    if (loading) {
        return (
            <div className="bg-white rounded-lg shadow p-4">
                <div className="animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-3"></div>
                    <div className="h-10 bg-gray-200 rounded mb-2"></div>
                    <div className="h-10 bg-gray-200 rounded"></div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-white rounded-lg shadow p-4">
                <div className="text-red-500 text-sm">{error}</div>
            </div>
        );
    }

    const alertesUrgentes = alertesPieces.filter(a => a.action === 'ACHAT_URGENT');
    const alertesSurveiller = alertesPieces.filter(a => a.action === 'SURVEILLER');

    return (
        <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                    🤖 Recommandations IA
                </h3>
                <button
                    onClick={() => navigate('/ia/aide-decision')}
                    className="text-xs text-blue-600 hover:text-blue-800"
                >
                    Voir tout →
                </button>
            </div>

            {/* Biens critiques */}
            {biensCritiques.length > 0 && (
                <div className="mb-4">
                    <p className="text-xs font-medium text-gray-500 mb-2">🏭 Biens critiques</p>
                    <div className="space-y-2">
                        {biensCritiques.slice(0, 3).map((bien) => (
                            <div
                                key={bien.bien_id}
                                className="p-2 rounded-lg border-l-4 bg-gray-50 cursor-pointer hover:bg-gray-100"
                                style={{ borderLeftColor: bien.score < 50 ? '#ef4444' : '#f59e0b' }}
                                onClick={() => navigate(`/biens/${bien.bien_id}`)}
                            >
                                <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-2">
                                        <span>{getScoreIcon(bien.score)}</span>
                                        <p className="font-medium text-sm">{bien.bien_designation}</p>
                                    </div>
                                    <span className={`text-xs px-2 py-0.5 rounded-full ${getScoreColor(bien.score)}`}>
                                        {bien.score}/100
                                    </span>
                                </div>
                                <p className="text-xs text-gray-500 mt-1 line-clamp-1">
                                    {bien.recommandation}
                                </p>
                            </div>
                        ))}
                    </div>
                    {biensCritiques.length > 3 && (
                        <button
                            onClick={() => navigate('/ia/aide-decision')}
                            className="text-xs text-blue-500 mt-2 hover:underline"
                        >
                            + {biensCritiques.length - 3} autres biens critiques
                        </button>
                    )}
                </div>
            )}

            {/* Alertes pièces */}
            {alertesUrgentes.length > 0 && (
                <div className="mb-4">
                    <p className="text-xs font-medium text-gray-500 mb-2">🔴 Réapprovisionnement urgent</p>
                    <div className="space-y-2">
                        {alertesUrgentes.slice(0, 2).map((alerte) => (
                            <div
                                key={alerte.piece_id}
                                className="p-2 rounded-lg bg-red-50 border-l-4 border-red-500 cursor-pointer"
                                onClick={() => navigate(`/pieces?search=${alerte.reference}`)}
                            >
                                <div className="flex justify-between items-center">
                                    <p className="font-medium text-sm">{alerte.designation}</p>
                                    <span className="text-xs font-bold text-red-600">
                                        Stock estimé: {Math.round(alerte.stock_estime_60j)} unités
                                    </span>
                                </div>
                                <div className="flex justify-between text-xs text-gray-600 mt-1">
                                    <span>Stock actuel: {alerte.stock_actuel}</span>
                                    <span>Recommandé: {alerte.quantite_recommandee}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                    {alertesUrgentes.length > 2 && (
                        <button
                            onClick={() => navigate('/ia/alertes-achat')}
                            className="text-xs text-red-500 mt-2 hover:underline"
                        >
                            + {alertesUrgentes.length - 2} autres alertes urgentes
                        </button>
                    )}
                </div>
            )}

            {/* Message si rien */}
            {biensCritiques.length === 0 && alertesPieces.length === 0 && (
                <div className="text-center py-6">
                    <p className="text-green-600 text-sm">✅ Aucune action urgente</p>
                    <p className="text-xs text-gray-400 mt-1">Tous les biens et stocks sont sains</p>
                </div>
            )}
        </div>
    );
};

export default IADecisionWidget;