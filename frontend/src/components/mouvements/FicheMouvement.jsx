import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { mouvementsService } from '../../services/mouvements';
import { formatDate } from '../../utils/formatters';

const TYPE_CONFIG = {
    TRANSFERT: { label: '🔄 Transfert', color: 'bg-blue-100 text-blue-700', icon: '🔄' },
    SORTIE: { label: '📤 Sortie', color: 'bg-orange-100 text-orange-700', icon: '📤' },
    CESSION: { label: '💰 Cession', color: 'bg-red-100 text-red-700', icon: '💰' },
    AFFECTATION: { label: '👤 Affectation', color: 'bg-purple-100 text-purple-700', icon: '👤' },
    RETOUR: { label: '↩️ Retour', color: 'bg-green-100 text-green-700', icon: '↩️' }
};

const FicheMouvement = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    
    const [mouvement, setMouvement] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchMouvement();
    }, [id]);

    const fetchMouvement = async () => {
        try {
            setLoading(true);
            const data = await mouvementsService.getById(id);
            setMouvement(data);
        } catch (err) {
            console.error('Erreur chargement mouvement:', err);
            setError('Impossible de charger les détails du mouvement');
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadJustificatif = () => {
        if (mouvement?.piece_justificative) {
            // Logique de téléchargement selon votre stockage
            window.open(mouvement.piece_justificative, '_blank');
        }
    };

    if (loading) {
        return <div className="text-center py-12">Chargement...</div>;
    }

    if (error || !mouvement) {
        return (
            <div className="max-w-4xl mx-auto p-6">
                <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
                    <h2 className="text-xl font-semibold text-red-700 mb-2">{error || 'Mouvement non trouvé'}</h2>
                    <button onClick={() => navigate('/mouvements')} className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
                        ← Retour aux mouvements
                    </button>
                </div>
            </div>
        );
    }

    const typeConfig = TYPE_CONFIG[mouvement.type_mouvement] || TYPE_CONFIG.TRANSFERT;

    return (
        <div className="max-w-4xl mx-auto p-6">
            {/* En-tête */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate('/mouvements')} className="text-gray-500 hover:text-gray-700">←</button>
                    <div>
                        <h1 className="text-2xl font-bold">
                            {typeConfig.icon} Mouvement #{mouvement.id_mouvement}
                        </h1>
                        <p className="text-sm text-gray-500">
                            Créé le {formatDate(mouvement.created_at)}
                        </p>
                    </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${typeConfig.color}`}>
                    {typeConfig.label}
                </span>
            </div>

            {/* Contenu principal */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Colonne gauche : Infos principales */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Bien concerné */}
                    <div className="bg-white rounded-lg shadow-sm border p-6">
                        <h3 className="font-semibold text-gray-700 mb-4">📦 Bien concerné</h3>
                        <div className="space-y-2">
                            <p className="font-medium">{mouvement.bien_designation || `Bien #${mouvement.id_bien}`}</p>
                            <p className="text-sm text-gray-500">ID: {mouvement.id_bien}</p>
                            <button
                                onClick={() => navigate(`/biens/${mouvement.id_bien}`)}
                                className="text-sm text-blue-600 hover:text-blue-800 mt-2"
                            >
                                Voir la fiche du bien →
                            </button>
                        </div>
                    </div>

                    {/* Détails du mouvement */}
                    <div className="bg-white rounded-lg shadow-sm border p-6">
                        <h3 className="font-semibold text-gray-700 mb-4">📋 Détails du mouvement</h3>
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm text-gray-500">Date du mouvement</p>
                                    <p className="font-medium">{formatDate(mouvement.date_mouvement)}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">Créé par</p>
                                    <p className="font-medium">{mouvement.utilisateur_nom || `Utilisateur #${mouvement.id}`}</p>
                                </div>
                            </div>

                            {(mouvement.localisation_source || mouvement.localisation_destination) && (
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Trajet</p>
                                    <div className="flex items-center gap-2">
                                        {mouvement.localisation_source && (
                                            <span className="px-2 py-1 bg-gray-100 rounded text-sm">
                                                📍 {mouvement.localisation_source}
                                            </span>
                                        )}
                                        {mouvement.localisation_source && mouvement.localisation_destination && (
                                            <span className="text-gray-400">→</span>
                                        )}
                                        {mouvement.localisation_destination && (
                                            <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-sm">
                                                🎯 {mouvement.localisation_destination}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div>
                                <p className="text-sm text-gray-500 mb-1">Raison</p>
                                <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">{mouvement.raison}</p>
                            </div>

                            {mouvement.responsable_sortie && (
                                <div>
                                    <p className="text-sm text-gray-500">Responsable de la sortie</p>
                                    <p className="font-medium">{mouvement.responsable_sortie}</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Pièce justificative */}
                    {mouvement.piece_justificative && (
                        <div className="bg-white rounded-lg shadow-sm border p-6">
                            <h3 className="font-semibold text-gray-700 mb-4">📎 Pièce justificative</h3>
                            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                <div>
                                    <p className="font-medium text-sm">{mouvement.piece_justificative.split('/').pop()}</p>
                                    <p className="text-xs text-gray-400">Document justificatif</p>
                                </div>
                                <button
                                    onClick={handleDownloadJustificatif}
                                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                                >
                                    📥 Télécharger
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Colonne droite : Métadonnées */}
                <div className="space-y-6">
                    <div className="bg-white rounded-lg shadow-sm border p-6">
                        <h3 className="font-semibold text-gray-700 mb-4">🔍 Traçabilité</h3>
                        <div className="space-y-3 text-sm">
                            <div className="flex justify-between">
                                <span className="text-gray-500">ID Mouvement</span>
                                <span className="font-mono">#{mouvement.id_mouvement}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">ID Bien</span>
                                <span className="font-mono">#{mouvement.id_bien}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">ID Utilisateur</span>
                                <span className="font-mono">#{mouvement.id}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Type</span>
                                <span>{mouvement.type_mouvement}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Créé le</span>
                                <span>{formatDate(mouvement.created_at)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="bg-white rounded-lg shadow-sm border p-6">
                        <h3 className="font-semibold text-gray-700 mb-4">⚡ Actions</h3>
                        <div className="space-y-2">
                            <button
                                onClick={() => navigate(`/biens/${mouvement.id_bien}`)}
                                className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm"
                            >
                                📦 Voir le bien
                            </button>
                            <button
                                onClick={() => navigate(`/mouvements/bien/${mouvement.id_bien}`)}
                                className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm"
                            >
                                📜 Historique complet
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FicheMouvement;