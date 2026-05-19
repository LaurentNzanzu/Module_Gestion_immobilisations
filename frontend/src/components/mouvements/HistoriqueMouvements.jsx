import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { mouvementsService } from '../../services/mouvements';
import { useAuth } from '../../hooks/useAuth';
import { formatDate } from '../../utils/formatters';

const TYPE_BADGE = {
    TRANSFERT: { label: '🔄', color: 'bg-blue-100 text-blue-700', desc: 'Transfert' },
    SORTIE: { label: '📤', color: 'bg-orange-100 text-orange-700', desc: 'Sortie' },
    CESSION: { label: '💰', color: 'bg-red-100 text-red-700', desc: 'Cession' },
    AFFECTATION: { label: '👤', color: 'bg-purple-100 text-purple-700', desc: 'Affectation' },
    RETOUR: { label: '↩️', color: 'bg-green-100 text-green-700', desc: 'Retour' }
};

const HistoriqueMouvements = ({ bienId, readOnly = false }) => {
    const navigate = useNavigate();
    const { user, canCreateMouvementType } = useAuth();
    
    const [mouvements, setMouvements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (bienId) {
            fetchHistorique();
        }
    }, [bienId]);

    const fetchHistorique = async () => {
        try {
            setLoading(true);
            const data = await mouvementsService.getByBien(bienId);
            setMouvements(data || []);
        } catch (err) {
            console.error('Erreur chargement historique mouvements:', err);
            setError('Impossible de charger l\'historique');
        } finally {
            setLoading(false);
        }
    };

    const handleNouveauMouvement = () => {
        navigate(`/mouvements/nouveau?bien_id=${bienId}`);
    };

    if (loading) {
        return <div className="text-center py-4 text-gray-400">Chargement de l'historique...</div>;
    }

    if (error) {
        return <div className="text-center py-4 text-red-500 text-sm">{error}</div>;
    }

    if (mouvements.length === 0) {
        return (
            <div className="text-center py-8 bg-gray-50 rounded-lg">
                <p className="text-gray-500 text-sm">Aucun mouvement enregistré pour ce bien</p>
                {!readOnly && !loading && (
                    <button
                        onClick={handleNouveauMouvement}
                        className="mt-3 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 text-sm disabled:opacity-50"
                        disabled={!canCreateMouvementType('TRANSFERT')}
                    >
                        + Enregistrer un mouvement
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <div className="flex justify-between items-center mb-4">
                <h4 className="font-semibold text-gray-700">📜 Historique des mouvements</h4>
                <span className="text-xs text-gray-400">{mouvements.length} mouvement(s)</span>
            </div>
            
            <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
                {mouvements.map((mvt, index) => {
                    const badge = TYPE_BADGE[mvt.type_mouvement] || TYPE_BADGE.TRANSFERT;
                    return (
                        <div
                            key={mvt.id_mouvement}
                            className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors border border-gray-100"
                            onClick={() => navigate(`/mouvements/${mvt.id_mouvement}`)}
                        >
                            {/* Badge type */}
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${badge.color}`} title={badge.desc}>
                                {badge.label}
                            </span>
                            
                            {/* Contenu */}
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="font-medium text-sm text-gray-700">{mvt.raison}</span>
                                    <span className="text-xs text-gray-400">•</span>
                                    <span className="text-xs text-gray-400">{formatDate(mvt.date_mouvement)}</span>
                                </div>
                                
                                {(mvt.localisation_source || mvt.localisation_destination) && (
                                    <div className="text-xs text-gray-500 flex items-center gap-1">
                                        {mvt.localisation_source && <span>📍 {mvt.localisation_source}</span>}
                                        {mvt.localisation_source && mvt.localisation_destination && <span>→</span>}
                                        {mvt.localisation_destination && <span>🎯 {mvt.localisation_destination}</span>}
                                    </div>
                                )}
                                
                                {mvt.responsable_sortie && (
                                    <div className="text-xs text-gray-400 mt-1">
                                        Resp: {mvt.responsable_sortie}
                                    </div>
                                )}
                                
                                {mvt.piece_justificative && (
                                    <div className="text-xs text-blue-500 mt-1 flex items-center gap-1">
                                        📎 Justificatif
                                    </div>
                                )}
                            </div>
                            
                            {/* Flèche + ID */}
                            <div className="text-right">
                                <span className="text-gray-400 text-xs block">#{mvt.id_mouvement}</span>
                                <span className="text-gray-400 text-sm">→</span>
                            </div>
                        </div>
                    );
                })}
            </div>
            
            {/* Voir tout l'historique */}
            <div className="flex justify-between items-center pt-2 border-t">
                <button
                    onClick={() => navigate(`/mouvements?bien_id=${bienId}`)}
                    className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                >
                    Voir l'historique complet →
                </button>
                
                {!readOnly && (
                    <button
                        onClick={handleNouveauMouvement}
                        className="px-3 py-1.5 bg-primary-500 text-white rounded-lg hover:bg-primary-600 text-sm disabled:opacity-50"
                        disabled={!canCreateMouvementType('TRANSFERT')}
                        title={!canCreateMouvementType('TRANSFERT') ? "Permissions insuffisantes" : ""}
                    >
                        + Nouveau
                    </button>
                )}
            </div>
        </div>
    );
};

export default HistoriqueMouvements;