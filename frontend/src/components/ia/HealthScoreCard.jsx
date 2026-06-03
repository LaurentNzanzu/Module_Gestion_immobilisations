// frontend/src/components/ia/HealthScoreCard.jsx
import React from 'react';

const HealthScoreCard = ({ healthScore, onRefresh }) => {
    if (!healthScore) return null;

    const getScoreColor = (score) => {
        if (score >= 90) return 'text-green-600';
        if (score >= 70) return 'text-yellow-600';
        if (score >= 50) return 'text-orange-600';
        return 'text-red-600';
    };

    const getScoreBgColor = (score) => {
        if (score >= 90) return 'bg-green-100';
        if (score >= 70) return 'bg-yellow-100';
        if (score >= 50) return 'bg-orange-100';
        return 'bg-red-100';
    };

    const getScoreIcon = (score) => {
        if (score >= 90) return '🟢';
        if (score >= 70) return '🟡';
        if (score >= 50) return '🟠';
        return '🔴';
    };

    const getStatutLabel = (statut) => {
        const labels = {
            'EXCELLENT': 'Excellent',
            'SURVEILLE': 'À surveiller',
            'CRITIQUE': 'Critique',
            'URGENT': 'Urgent'
        };
        return labels[statut] || statut;
    };

    return (
        <div className="bg-white rounded-lg shadow p-5 border border-gray-200">
            <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                    📊 Score de santé
                </h3>
                {onRefresh && (
                    <button
                        onClick={onRefresh}
                        className="text-gray-400 hover:text-gray-600 text-sm"
                        title="Actualiser"
                    >
                        🔄
                    </button>
                )}
            </div>

            {/* Score principal */}
            <div className="flex items-center justify-between mb-4">
                <div className="text-center">
                    <div className={`text-5xl font-bold ${getScoreColor(healthScore.score)}`}>
                        {healthScore.score}
                    </div>
                    <div className="text-xs text-gray-500">/100</div>
                </div>
                <div className={`px-4 py-2 rounded-full ${getScoreBgColor(healthScore.score)}`}>
                    <span className="text-lg mr-1">{getScoreIcon(healthScore.score)}</span>
                    <span className="font-medium">{getStatutLabel(healthScore.statut)}</span>
                </div>
            </div>

            {/* Recommandation */}
            <div className="bg-gray-50 p-3 rounded-lg mb-4">
                <p className="text-sm text-gray-700 font-medium">💡 Recommandation</p>
                <p className="text-sm text-gray-600">{healthScore.recommandation}</p>
            </div>

            {/* Détails des métriques */}
            <div className="space-y-2">
                <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Valeur nette comptable (VNC)</span>
                    <span className="font-medium">{healthScore.vnc?.toLocaleString()} FCFA</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Valeur d'origine</span>
                    <span className="font-medium">{healthScore.valeur_origine?.toLocaleString()} FCFA</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Coût maintenance (12 mois)</span>
                    <span className="font-medium text-orange-600">{healthScore.cout_maintenance_12m?.toLocaleString()} FCFA</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Fréquence des pannes (12 mois)</span>
                    <span className="font-medium">{healthScore.frequence_pannes_12m} fois</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Âge du bien</span>
                    <span className="font-medium">{healthScore.age_actuel_ans?.toFixed(1)} ans</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Durée de vie totale</span>
                    <span className="font-medium">{healthScore.duree_vie_totale} ans</span>
                </div>
            </div>

            {/* Barre de progression visuelle */}
            <div className="mt-4">
                <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                        className={`h-2 rounded-full transition-all duration-500 ${
                            healthScore.score >= 90 ? 'bg-green-500' :
                            healthScore.score >= 70 ? 'bg-yellow-500' :
                            healthScore.score >= 50 ? 'bg-orange-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${healthScore.score}%` }}
                    ></div>
                </div>
            </div>

            <p className="text-xs text-gray-400 mt-3">
                Dernière analyse: {new Date(healthScore.date_analyse).toLocaleString()}
            </p>
        </div>
    );
};

export default HealthScoreCard;