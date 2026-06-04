// frontend/src/components/ia/AlertesAchatPage.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { iaService } from '../../services/ia';
import AlertesAchatCard from './AlertesAchatCard';

const AlertesAchatPage = () => {
    const navigate = useNavigate();
    const [alertes, setAlertes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchAlertes = async () => {
        try {
            setLoading(true);
            const data = await iaService.getAlertesAchat();
            setAlertes(data);
            setError(null);
        } catch (err) {
            console.error('Erreur chargement alertes:', err);
            setError('Impossible de charger les alertes d\'achat');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAlertes();
    }, []);

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="max-w-5xl mx-auto p-6">
            <div className="flex items-center gap-3 mb-6">
                <button onClick={() => navigate(-1)} className="text-gray-500 hover:text-gray-700">
                    ←
                </button>
                <div>
                    <h1 className="text-2xl font-bold">📦 Alertes réapprovisionnement</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Pièces nécessitant une commande immédiate ou à surveiller
                    </p>
                </div>
                <button
                    onClick={fetchAlertes}
                    className="ml-auto px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                >
                    🔄 Actualiser
                </button>
            </div>

            {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-lg mb-6">
                    {error}
                </div>
            )}

            {alertes.length === 0 ? (
                <div className="bg-green-50 border border-green-200 rounded-lg p-8 text-center">
                    <div className="text-4xl mb-3">✅</div>
                    <h2 className="text-xl font-semibold text-green-700 mb-2">Stock suffisant</h2>
                    <p className="text-green-600">
                        Aucune alerte de réapprovisionnement pour le moment.
                        Toutes les pièces ont un stock suffisant.
                    </p>
                    <button
                        onClick={() => navigate('/pieces')}
                        className="mt-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                        📦 Gérer le stock
                    </button>
                </div>
            ) : (
                <>
                    <div className="mb-4 flex gap-2">
                        <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm">
                            🔴 Urgent: {alertes.filter(a => a.action === 'ACHAT_URGENT').length}
                        </span>
                        <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm">
                            🟡 À surveiller: {alertes.filter(a => a.action === 'SURVEILLER').length}
                        </span>
                    </div>
                    <AlertesAchatCard alertes={alertes} onRefresh={fetchAlertes} />
                </>
            )}
        </div>
    );
};

export default AlertesAchatPage;