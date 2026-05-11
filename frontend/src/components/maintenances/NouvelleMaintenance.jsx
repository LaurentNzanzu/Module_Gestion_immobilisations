import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { maintenancesService } from '../../services/maintenances';
import { biensService } from '../../services/biens';
import { useAuth } from '../../hooks/useAuth';

const NouvelleMaintenance = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { user } = useAuth();
    
    const [biens, setBiens] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    // Initialisation du formulaire
    const [formData, setFormData] = useState({
        id_bien: searchParams.get('bien_id') || '',
        type_maintenance: 'PREVENTIVE',
        date_planifiee: new Date().toISOString().slice(0, 16),
        description: '',
        periodicite_jours: ''
    });

    useEffect(() => {
        loadBiens();
    }, []);

    const loadBiens = async () => {
        try {
            const data = await biensService.getAll({ limit: 100 });
            setBiens(data.biens || []);
        } catch (err) {
            console.error('Erreur chargement biens:', err);
        } finally {
            setLoading(false);
        }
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
            // Redirection vers le planning après succès
            navigate('/maintenances/planning');
        } catch (err) {
            setError(err.response?.data?.detail || 'Erreur lors de la création');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="p-6 text-center">Chargement...</div>;

    return (
        <div className="max-w-2xl mx-auto p-6">
            <div className="flex items-center gap-3 mb-6">
                <button onClick={() => navigate(-1)} className="text-gray-500 hover:text-gray-700">←</button>
                <h1 className="text-2xl font-bold">Planifier une maintenance</h1>
            </div>

            <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow border space-y-4">
                {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg">{error}</div>}

                <div>
                    <label className="block text-sm font-medium mb-1">Bien concerné *</label>
                    <select
                        value={formData.id_bien}
                        onChange={e => setFormData({...formData, id_bien: e.target.value})}
                        className="w-full px-3 py-2 border rounded-lg"
                        required
                    >
                        <option value="">Sélectionner un bien</option>
                        {biens.map(b => (
                            <option key={b.id_bien} value={b.id_bien}>
                                {b.marque || b.fabricant} {b.modele} - {b.type_bien}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Type de maintenance *</label>
                    <select
                        value={formData.type_maintenance}
                        onChange={e => setFormData({...formData, type_maintenance: e.target.value})}
                        className="w-full px-3 py-2 border rounded-lg"
                    >
                        <option value="PREVENTIVE">🔧 Préventive</option>
                        <option value="CORRECTIVE">🛠️ Corrective</option>
                        <option value="PREDICTIVE">📊 Prédictive</option>
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Date planifiée *</label>
                    <input
                        type="datetime-local"
                        value={formData.date_planifiee}
                        onChange={e => setFormData({...formData, date_planifiee: e.target.value})}
                        className="w-full px-3 py-2 border rounded-lg"
                        required
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Description *</label>
                    <textarea
                        value={formData.description}
                        onChange={e => setFormData({...formData, description: e.target.value})}
                        className="w-full px-3 py-2 border rounded-lg"
                        rows={3}
                        required
                    />
                </div>

                {formData.type_maintenance === 'PREVENTIVE' && (
                    <div>
                        <label className="block text-sm font-medium mb-1">Périodicité (jours)</label>
                        <input
                            type="number"
                            value={formData.periodicite_jours}
                            onChange={e => setFormData({...formData, periodicite_jours: e.target.value})}
                            className="w-full px-3 py-2 border rounded-lg"
                            placeholder="Ex: 30"
                        />
                    </div>
                )}

                <div className="flex justify-end gap-3 pt-4">
                    <button type="button" onClick={() => navigate(-1)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                        Annuler
                    </button>
                    <button type="submit" disabled={submitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
                        {submitting ? 'Création...' : 'Planifier'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default NouvelleMaintenance;