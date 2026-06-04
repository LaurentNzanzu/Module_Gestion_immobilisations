// frontend/src/components/ia/DecisionStrategiqueCard.jsx
import React from 'react';

const DecisionStrategiqueCard = ({ decision, onRefresh }) => {
    if (!decision) return null;

    const getDecisionClass = (decisionType) => {
        if (decisionType === 'REMPLACEMENT_RECOMMANDE') return 'bg-red-50 border-red-200';
        if (decisionType === 'CONSERVATION') return 'bg-green-50 border-green-200';
        return 'bg-yellow-50 border-yellow-200';
    };

    const getDecisionIcon = (decisionType) => {
        if (decisionType === 'REMPLACEMENT_RECOMMANDE') return '🔴';
        if (decisionType === 'CONSERVATION') return '🟢';
        return '🟡';
    };

    const getDecisionLabel = (decisionType) => {
        if (decisionType === 'REMPLACEMENT_RECOMMANDE') return 'Remplacement recommandé';
        if (decisionType === 'CONSERVATION') return 'Conservation recommandée';
        return decisionType;
    };

    return (
        <div className={`rounded-lg shadow p-6 ${getDecisionClass(decision.decision)}`}>
            <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                    {getDecisionIcon(decision.decision)} Décision stratégique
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

            {/* Résumé de la décision */}
            <div className="mb-4 p-3 bg-white/50 rounded-lg">
                <p className="text-sm font-medium text-gray-700">
                    {getDecisionLabel(decision.decision)}
                </p>
                {decision.delai !== 'N/A' && (
                    <p className="text-xs text-gray-500 mt-1">
                        Délai préconisé: {decision.delai === '6_mois' ? '6 mois' : decision.delai}
                    </p>
                )}
            </div>

            {/* Comparaison des coûts */}
            <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="bg-white/50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500">💰 Coût annuel si CONSERVATION</p>
                    <p className="text-xl font-bold text-red-600">
                        {decision.cout_conserver_annuel?.toLocaleString()} FCFA
                    </p>
                </div>
                <div className="bg-white/50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500">🔄 Coût annuel si REMPLACEMENT</p>
                    <p className="text-xl font-bold text-green-600">
                        {decision.cout_remplacer_annuel?.toLocaleString()} FCFA
                    </p>
                </div>
            </div>

            {/* Économie potentielle */}
            <div className="bg-white/50 p-3 rounded-lg mb-4">
                <p className="text-sm text-gray-500">📊 Économie potentielle</p>
                <p className="text-2xl font-bold text-blue-600">
                    {decision.economie_annuelle?.toLocaleString()} FCFA / an
                </p>
                {decision.economie_annuelle > 0 ? (
                    <p className="text-xs text-green-600 mt-1">✅ Le remplacement est plus économique</p>
                ) : decision.economie_annuelle < 0 ? (
                    <p className="text-xs text-red-600 mt-1">⚠️ La conservation reste plus économique</p>
                ) : null}
            </div>

            {/* Raisons */}
            {decision.raisons && decision.raisons.length > 0 && (
                <div className="mb-4">
                    <p className="text-sm font-medium text-gray-700 mb-2">📋 Raisons:</p>
                    <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
                        {decision.raisons.map((raison, idx) => (
                            <li key={idx}>{raison}</li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Actions suggérées */}
            {decision.actions_suggerees && decision.actions_suggerees.length > 0 && (
                <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">⚡ Actions suggérées:</p>
                    <ul className="space-y-1 text-sm text-gray-600">
                        {decision.actions_suggerees.map((action, idx) => (
                            <li key={idx} className="flex items-center gap-2">
                                <span className="text-blue-500">→</span> {action}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Date d'analyse */}
            <p className="text-xs text-gray-400 mt-4 pt-3 border-t border-gray-100">
                Analyse générée le {new Date(decision.date_analyse).toLocaleString()}
            </p>
        </div>
    );
};

export default DecisionStrategiqueCard;