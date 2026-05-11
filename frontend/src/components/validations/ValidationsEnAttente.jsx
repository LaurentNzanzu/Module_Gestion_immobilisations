import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { validationsService } from '../../services/validations';
import { useAuth } from '../../hooks/useAuth';
import { formatPrice, formatDate } from '../../utils/formatters';

const ValidationsEnAttente = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [besoins, setBesoins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchBesoins();
    }, []);

    const fetchBesoins = async () => {
        try {
            setLoading(true);
            const data = await validationsService.getEnAttente();
            setBesoins(data);
        } catch (err) {
            setError('Impossible de charger les validations en attente');
        } finally {
            setLoading(false);
        }
    };

    const getRoleLabel = () => {
        const role = user?.role?.nom?.toUpperCase();
        const labels = {
            'DG': '👔 Direction Générale',
            'COMPTABLE': '💰 Service Comptable',
            'CAISSE': '💵 Service Caisse'
        };
        return labels[role] || 'Validation';
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold">✅ Validations en attente</h1>
                <p className="text-sm text-gray-500 mt-1">{getRoleLabel()}</p>
            </div>

            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg">
                    {error}
                </div>
            )}

            {besoins.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-lg">
                    <p className="text-gray-500">Aucune validation en attente</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {besoins.map(besoin => (
                        <div
                            key={besoin.id_besoin}
                            className="bg-white border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                            onClick={() => navigate(`/validations/${besoin.id_besoin}`)}
                        >
                            <div className="flex justify-between items-start">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <h3 className="font-semibold">
                                            Demande {besoin.numero_demande}
                                        </h3>
                                        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                                            {besoin.statut}
                                        </span>
                                    </div>
                                    
                                    {besoin.bien_designation && (
                                        <p className="text-sm text-gray-600 mb-1">
                                            📍 {besoin.bien_designation}
                                        </p>
                                    )}
                                    
                                    {besoin.panne_description && (
                                        <p className="text-sm text-gray-500 line-clamp-2 mb-2">
                                            {besoin.panne_description}
                                        </p>
                                    )}
                                    
                                    <div className="flex gap-4 text-xs text-gray-400">
                                        <span>📅 {formatDate(besoin.date_creation)}</span>
                                        <span>💰 {formatPrice(besoin.montant_total)}</span>
                                        <span>📦 {besoin.nombre_lignes} pièce(s)</span>
                                    </div>
                                </div>
                                
                                <div className="text-right">
                                    <div className="text-lg font-bold text-primary-600">
                                        {formatPrice(besoin.montant_total)}
                                    </div>
                                    <button className="text-sm text-primary-500 hover:text-primary-700 mt-2">
                                        Voir détails →
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ValidationsEnAttente;