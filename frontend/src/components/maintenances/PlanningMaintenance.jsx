import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { maintenancesService } from '../../services/maintenances';
import { biensService } from '../../services/biens';
import { useAuth } from '../../hooks/useAuth';
import { formatDate, formatPrice } from '../../utils/formatters';

const PlanningMaintenance = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [maintenances, setMaintenances] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        id_bien: '',
        type_maintenance: 'PREVENTIVE',
        date_planifiee: '',
        description: '',
        periodicite_jours: null
    });
    const [biens, setBiens] = useState([]);
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const TYPE_LABELS = {
        'PREVENTIVE': { label: '🔧 Préventive', color: 'bg-blue-100 text-blue-700' },
        'CORRECTIVE': { label: '🛠️ Corrective', color: 'bg-orange-100 text-orange-700' },
        'PREDICTIVE': { label: '📊 Prédictive', color: 'bg-purple-100 text-purple-700' }
    };

    const STATUT_LABELS = {
        'PLANIFIEE': { label: '📅 Planifiée', color: 'bg-gray-100 text-gray-700' },
        'EN_COURS': { label: '⚙️ En cours', color: 'bg-yellow-100 text-yellow-700' },
        'TERMINEE': { label: '✅ Terminée', color: 'bg-green-100 text-green-700' },
        'REPORTEE': { label: '⏰ Reportée', color: 'bg-red-100 text-red-700' },
        'ANNULEE': { label: '❌ Annulée', color: 'bg-gray-300 text-gray-500' }
    };

    const fetchMaintenances = useCallback(async () => {
        try {
            setLoading(true);
            let data;
            
            if (filter === 'a-venir') {
                data = await maintenancesService.getAVenir();
            } else if (filter === 'en-retard') {
                data = await maintenancesService.getEnRetard();
            } else if (filter === 'mes') {
                data = await maintenancesService.getMesMaintenances();
            } else {
                const biensData = await biensService.getAll({ limit: 100 });
                const allMaintenances = [];
                for (const bien of (biensData.biens || [])) {
                    try {
                        const maints = await maintenancesService.getByBienId(bien.id_bien);
                        allMaintenances.push(...maints);
                    } catch (e) {}
                }
                data = allMaintenances;
            }
            
            const filtered = searchTerm ? data.filter(m =>
                m.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                m.bien_designation?.toLowerCase().includes(searchTerm.toLowerCase())
            ) : data;
            
            setMaintenances(filtered || []);
        } catch (err) {
            console.error('Erreur chargement maintenances:', err);
            setError('Impossible de charger les maintenances');
        } finally {
            setLoading(false);
        }
    }, [filter, searchTerm]);

    useEffect(() => {
        fetchMaintenances();
    }, [fetchMaintenances]);

    const loadBiens = async () => {
        try {
            const data = await biensService.getAll({ limit: 500 });
            setBiens(data.biens || []);
        } catch (err) {
            console.error('Erreur chargement biens:', err);
        }
    };

    const handleOpenForm = () => {
        loadBiens();
        setFormData({
            id_bien: '',
            type_maintenance: 'PREVENTIVE',
            date_planifiee: new Date().toISOString().slice(0, 16),
            description: '',
            periodicite_jours: null
        });
        setShowForm(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);
        
        try {
            await maintenancesService.create({
                id_bien: parseInt(formData.id_bien),
                type_maintenance: formData.type_maintenance,
                date_planifiee: new Date(formData.date_planifiee).toISOString(),
                description: formData.description,
                periodicite_jours: formData.periodicite_jours ? parseInt(formData.periodicite_jours) : null
            });
            setShowForm(false);
            fetchMaintenances();
        } catch (err) {
        // ✅ Gestion robuste des erreurs FastAPI
        let errorMsg = 'Erreur lors de la planification';
        
        if (err.response?.status === 422 && Array.isArray(err.response.data?.detail)) {
            // FastAPI retourne un tableau d'erreurs de validation
            errorMsg = err.response.data.detail
                .map(e => {
                    const field = e.loc?.slice(1)?.join('.') || 'champ';
                    return `${field}: ${e.msg}`;
                })
                .join('; ');
        } else if (err.response?.data?.detail) {
            errorMsg = typeof err.response.data.detail === 'string' 
                ? err.response.data.detail 
                : JSON.stringify(err.response.data.detail);
        } else if (err.message) {
            errorMsg = err.message;
        }
        
        setError(errorMsg);
        console.error('Erreur création maintenance:', err);
        }
    };

    const joursRestants = (datePlanifiee) => {
        const diff = new Date(datePlanifiee) - new Date();
        const jours = Math.ceil(diff / (1000 * 60 * 60 * 24));
        if (jours < 0) return '⚠️ En retard';
        if (jours === 0) return '🔔 Aujourd\'hui';
        return `${jours} jour(s) restant(s)`;
    };

    if (loading) {
        return <div className="text-center py-12">Chargement du planning...</div>;
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold">🔧 Planning des maintenances</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Planifiez et suivez les interventions sur vos équipements
                    </p>
                </div>
                {user?.roles?.includes('TECHNICIEN') && (
                    <button
                        onClick={handleOpenForm}
                        className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
                    >
                        + Nouvelle maintenance
                    </button>
                )}
            </div>

            <div className="flex flex-wrap gap-2 items-center justify-between">
                <div className="flex gap-2">
                    {['all', 'a-venir', 'en-retard', 'mes'].map(f => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-3 py-1 rounded-full text-sm ${
                                filter === f
                                    ? 'bg-primary-500 text-white'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                        >
                            {f === 'all' && '📋 Toutes'}
                            {f === 'a-venir' && '📅 À venir'}
                            {f === 'en-retard' && '⚠️ En retard'}
                            {f === 'mes' && '👤 Mes interventions'}
                        </button>
                    ))}
                </div>
                <div className="relative">
                    <input
                        type="text"
                        placeholder="Rechercher..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-8 pr-4 py-1 border border-gray-300 rounded-lg text-sm"
                    />
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg">{error}</div>
            )}

            {maintenances.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-lg">
                    <p className="text-gray-500">Aucune maintenance trouvée</p>
                    <button
                        onClick={handleOpenForm}
                        className="text-primary-500 mt-2 inline-block"
                    >
                        Planifier une maintenance →
                    </button>
                </div>
            ) : (
                <div className="space-y-3">
                    {maintenances.map(m => {
                        const typeInfo = TYPE_LABELS[m.type_maintenance] || TYPE_LABELS.PREVENTIVE;
                        const statutInfo = STATUT_LABELS[m.statut] || STATUT_LABELS.PLANIFIEE;
                        const reste = joursRestants(m.date_planifiee);
                        
                        return (
                            <div
                                key={m.id_maintenance}
                                className="bg-white border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                                onClick={() => navigate(`/maintenances/${m.id_maintenance}`)}
                            >
                                <div className="flex flex-wrap justify-between items-start gap-3">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-2">
                                            <span className={`text-xs px-2 py-0.5 rounded-full ${typeInfo.color}`}>
                                                {typeInfo.label}
                                            </span>
                                            <span className={`text-xs px-2 py-0.5 rounded-full ${statutInfo.color}`}>
                                                {statutInfo.label}
                                            </span>
                                            {reste && m.statut === 'PLANIFIEE' && (
                                                <span className={`text-xs ${reste.includes('retard') ? 'text-red-500' : 'text-blue-500'}`}>
                                                    {reste}
                                                </span>
                                            )}
                                        </div>
                                        <p className="font-medium">{m.description}</p>
                                        <p className="text-sm text-gray-500 mt-1">
                                            Bien: {m.bien_designation || `ID: ${m.id_bien}`}
                                        </p>
                                        <div className="flex gap-4 mt-2 text-xs text-gray-400">
                                            <span>📅 Planifiée: {formatDate(m.date_planifiee)}</span>
                                            {m.date_debut_reelle && <span>▶️ Début: {formatDate(m.date_debut_reelle)}</span>}
                                            {m.date_fin_reelle && <span>✅ Fin: {formatDate(m.date_fin_reelle)}</span>}
                                            {m.cout > 0 && <span>💰 {formatPrice(m.cout)}</span>}
                                        </div>
                                        {m.observation && (
                                            <p className="text-xs text-gray-400 mt-1">📝 {m.observation}</p>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <div className="text-xs text-gray-400">
                                            #{m.id_maintenance}
                                        </div>
                                        {m.jours_restants > 0 && m.statut === 'PLANIFIEE' && (
                                            <div className="mt-1 text-sm font-medium text-primary-500">
                                                {m.jours_restants}j
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {showForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
                        <h3 className="text-xl font-semibold mb-4">Planifier une maintenance</h3>
                        {error && (
                            <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4">{error}</div>
                        )}
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Type de maintenance *
                                </label>
                                <select
                                    value={formData.type_maintenance}
                                    onChange={(e) => setFormData({ ...formData, type_maintenance: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                >
                                    <option value="PREVENTIVE">🔧 Préventive</option>
                                    <option value="CORRECTIVE">🛠️ Corrective</option>
                                    <option value="PREDICTIVE">📊 Prédictive</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Bien concerné *
                                </label>
                                <select
                                    value={formData.id_bien}
                                    onChange={(e) => setFormData({ ...formData, id_bien: e.target.value })}
                                    required
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                >
                                    <option value="">Sélectionner un bien</option>
                                    {biens.map(b => (
                                        <option key={b.id_bien} value={b.id_bien}>
                                            {b.marque || b.fabricant} {b.modele || ''} - {b.type_bien}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Date planifiée *
                                </label>
                                <input
                                    type="datetime-local"
                                    value={formData.date_planifiee}
                                    onChange={(e) => setFormData({ ...formData, date_planifiee: e.target.value })}
                                    required
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Description *
                                </label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    required
                                    rows={3}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    placeholder="Décrivez l'intervention à réaliser..."
                                />
                            </div>
                            {formData.type_maintenance === 'PREVENTIVE' && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Périodicité (jours)
                                    </label>
                                    <input
                                        type="number"
                                        value={formData.periodicite_jours || ''}
                                        onChange={(e) => setFormData({ ...formData, periodicite_jours: e.target.value ? parseInt(e.target.value) : null })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                        placeholder="Ex: 30 (répéter tous les 30 jours)"
                                    />
                                    <p className="text-xs text-gray-400 mt-1">
                                        Si renseigné, une nouvelle maintenance sera automatiquement planifiée après chaque intervention.
                                    </p>
                                </div>
                            )}
                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50"
                                >
                                    {submitting ? 'Planification...' : '✅ Planifier'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PlanningMaintenance;