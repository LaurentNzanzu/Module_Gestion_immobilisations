// frontend/src/components/dashboard/widgets/IADecisionWidget.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { iaService } from '../../../services/ia';

const IADecisionWidget = () => {
    const navigate = useNavigate();
    const [biensCritiques, setBiensCritiques] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchRecommandations();
    }, []);

    const fetchRecommandations = async () => {
        try {
            setLoading(true);
            const data = await iaService.getRecommandationsParc();
            // Filtrer les biens avec score < 70 (CRITIQUE ou URGENT)
            const critiques = data.filter(b => b.score < 70);
            // Trier par score croissant (le plus critique en premier)
            critiques.sort((a, b) => a.score - b.score);
            setBiensCritiques(critiques.slice(0, 5)); // Top 5 des plus critiques
        } catch (err) {
            console.error('Erreur chargement recommandations IA:', err);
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

            {biensCritiques.length === 0 ? (
                <div className="text-center py-6">
                    <p className="text-green-600 text-sm">✅ Aucun bien critique</p>
                    <p className="text-xs text-gray-400 mt-1">Tous les biens sont en bonne santé</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {biensCritiques.map((bien, index) => (
                        <div
                            key={bien.bien_id}
                            className="p-3 rounded-lg border-l-4 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors"
                            style={{
                                borderLeftColor: bien.score < 50 ? '#ef4444' : bien.score < 70 ? '#f59e0b' : '#eab308'
                            }}
                            onClick={() => navigate(`/biens/${bien.bien_id}`)}
                        >
                            <div className="flex justify-between items-start">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-lg">{getScoreIcon(bien.score)}</span>
                                        <p className="font-medium text-gray-800 text-sm">
                                            {bien.bien_designation}
                                        </p>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                                        {bien.recommandation}
                                    </p>
                                    <div className="flex items-center gap-2 mt-2">
                                        <span className={`text-xs px-2 py-0.5 rounded-full ${getScoreColor(bien.score)}`}>
                                            Score: {bien.score}/100
                                        </span>
                                        <span className="text-xs text-gray-400">
                                            {bien.frequence_pannes_12m} panne(s)/an
                                        </span>
                                    </div>
                                </div>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        navigate(`/ia/aide-decision?bien_id=${bien.bien_id}`);
                                    }}
                                    className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
                                >
                                    Analyser
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {biensCritiques.length > 0 && (
                <div className="mt-4 pt-3 border-t border-gray-100">
                    <p className="text-xs text-gray-400">
                        {biensCritiques.length} bien(s) nécessite(nt) une attention particulière
                    </p>
                </div>
            )}
        </div>
    );
};

export default IADecisionWidget;