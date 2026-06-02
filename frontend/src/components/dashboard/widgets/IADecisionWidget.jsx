// frontend/src/components/dashboard/widgets/IADecisionWidget.jsx
import React, { useState, useEffect } from 'react';
import { iaService } from '../../../services/ia';
import { Link } from 'react-router-dom';
import { ShieldExclamationIcon, ClockIcon, ShoppingBagIcon } from '@heroicons/react/24/outline';

const IADecisionWidget = () => {
    const [alertes, setAlertes] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchAlertes();
    }, []);

    const fetchAlertes = async () => {
        try {
            setLoading(true);
            // Combinaison d'alertes critiques
            const [scores, alertesAchat] = await Promise.allSettled([
                iaService.getRecommandationsParc(),
                iaService.getAlertesAchat()
            ]);

            const alertesCritiques = scores.value?.filter(s => s.statut === 'URGENT' || s.statut === 'CRITIQUE') || [];
            const alertesAchatUrgentes = alertesAchat.value?.filter(a => a.action === 'ACHAT_URGENT') || [];

            setAlertes([
                ...alertesCritiques.map(a => ({ type: 'bien', ...a })),
                ...alertesAchatUrgentes.map(a => ({ type: 'achat', ...a }))
            ].slice(0, 5)); // Limiter à 5
        } catch (err) {
            console.error('Erreur chargement alertes IA:', err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="p-4 text-center text-gray-500">Chargement...</div>;

    return (
        <div className="bg-white rounded-xl shadow-sm border p-4">
            <div className="flex justify-between items-center mb-3">
                <h3 className="font-semibold text-gray-700">🤖 OKAPI VISION</h3>
                <ShieldExclamationIcon className="w-5 h-5 text-red-500" />
            </div>
            {alertes.length === 0 ? (
                <p className="text-sm text-gray-500">Aucune alerte critique pour le moment.</p>
            ) : (
                <div className="space-y-2">
                    {alertes.map((a, index) => (
                        <div key={index} className={`p-2 rounded-lg border-l-4 ${
                            a.statut === 'URGENT' ? 'border-red-500 bg-red-50' : 
                            a.statut === 'CRITIQUE' ? 'border-orange-500 bg-orange-50' : 
                            'border-yellow-500 bg-yellow-50'
                        }`}>
                            <div className="flex justify-between">
                                <p className="text-xs font-medium">
                                    {a.type === 'bien' ? a.bien_designation : a.designation}
                                </p>
                                <span className={`px-1.5 py-0.5 rounded-full text-xs ${
                                    a.statut === 'URGENT' ? 'bg-red-100 text-red-800' : 
                                    a.statut === 'CRITIQUE' ? 'bg-orange-100 text-orange-800' : 
                                    'bg-yellow-100 text-yellow-800'
                                }`}>
                                    {a.statut || a.action}
                                </span>
                            </div>
                            <p className="text-xs text-gray-600 mt-1">{a.recommandation || a.intervention_recommandee || 'Action requise'}</p>
                        </div>
                    ))}
                </div>
            )}
            <Link to="/ia/aide-decision" className="block mt-3 text-xs text-blue-600 hover:underline text-center">
                Voir toutes les recommandations →
            </Link>
        </div>
    );
};

export default IADecisionWidget;