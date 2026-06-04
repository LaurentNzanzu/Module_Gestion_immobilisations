// frontend/src/components/ia/AlertesAchatCard.jsx
import React from 'react';

const AlertesAchatCard = ({ alertes, onRefresh }) => {
    if (!alertes || alertes.length === 0) return null;

    const getActionClass = (action) => {
        if (action === 'ACHAT_URGENT') return 'bg-red-50 border-red-200';
        if (action === 'SURVEILLER') return 'bg-yellow-50 border-yellow-200';
        return 'bg-gray-50 border-gray-200';
    };

    const getActionIcon = (action) => {
        if (action === 'ACHAT_URGENT') return '🔴';
        if (action === 'SURVEILLER') return '🟡';
        return '🟢';
    };

    const getActionLabel = (action) => {
        if (action === 'ACHAT_URGENT') return 'Achat urgent';
        if (action === 'SURVEILLER') return 'À surveiller';
        return 'OK';
    };

    return (
        <div className="bg-white rounded-lg shadow p-5 border border-gray-200">
            <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                    📦 Alertes réapprovisionnement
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

            <div className="space-y-3">
                {alertes.map((alerte, idx) => (
                    <div
                        key={alerte.piece_id}
                        className={`p-4 rounded-lg border ${getActionClass(alerte.action)}`}
                    >
                        <div className="flex justify-between items-start">
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-lg">{getActionIcon(alerte.action)}</span>
                                    <h4 className="font-bold text-gray-800">
                                        {alerte.designation}
                                    </h4>
                                    <span className="text-xs text-gray-400 font-mono">
                                        {alerte.reference}
                                    </span>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-2 mt-2 text-sm">
                                    <div>
                                        <span className="text-gray-500">Stock actuel:</span>
                                        <span className={`ml-2 font-medium ${
                                            alerte.stock_actuel < alerte.stock_minimum 
                                                ? 'text-red-600' 
                                                : 'text-gray-800'
                                        }`}>
                                            {alerte.stock_actuel}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-gray-500">Stock minimum:</span>
                                        <span className="ml-2 font-medium text-gray-800">
                                            {alerte.stock_minimum}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-gray-500">Consommation mensuelle:</span>
                                        <span className="ml-2 font-medium text-gray-800">
                                            {alerte.consommation_mensuelle_moyenne}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-gray-500">Stock estimé à J+60:</span>
                                        <span className={`ml-2 font-medium ${
                                            alerte.stock_estime_60j < 0 
                                                ? 'text-red-600' 
                                                : 'text-gray-800'
                                        }`}>
                                            {alerte.stock_estime_60j}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="text-right">
                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                    alerte.action === 'ACHAT_URGENT' 
                                        ? 'bg-red-500 text-white' 
                                        : 'bg-yellow-500 text-white'
                                }`}>
                                    {getActionLabel(alerte.action)}
                                </span>
                                {alerte.quantite_recommandee > 0 && (
                                    <div className="mt-2">
                                        <p className="text-xs text-gray-500">Quantité recommandée</p>
                                        <p className="text-xl font-bold text-blue-600">
                                            {alerte.quantite_recommandee}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                        
                        {alerte.action === 'ACHAT_URGENT' && (
                            <div className="mt-3 flex gap-2">
                                <button className="px-3 py-1 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700">
                                    🛒 Créer un besoin
                                </button>
                                <button className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-lg hover:bg-gray-200">
                                    📊 Voir historique
                                </button>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            <div className="mt-4 pt-3 border-t border-gray-100">
                <p className="text-xs text-gray-400">
                    {alertes.filter(a => a.action === 'ACHAT_URGENT').length} alerte(s) urgente(s)
                </p>
            </div>
        </div>
    );
};

export default AlertesAchatCard;