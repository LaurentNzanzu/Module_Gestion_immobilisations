import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { maintenancesService } from '../../services/maintenances';
import { biensService } from '../../services/biens';
import { useAuth } from '../../hooks/useAuth';
import { formatDate, formatPrice } from '../../utils/formatters';

const FicheMaintenance = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, hasPermission } = useAuth();
    
    const [maintenance, setMaintenance] = useState(null);
    const [bien, setBien] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showTerminerForm, setShowTerminerForm] = useState(false);
    const [terminerData, setTerminerData] = useState({ rapport: '', cout: '', pieces_remplacees: '' });
    const [submitting, setSubmitting] = useState(false);

    const TYPE_LABELS = {
        'PREVENTIVE': { label: 'Préventive', icon: '🔧', color: 'bg-blue-100 text-blue-700' },
        'CORRECTIVE': { label: 'Corrective', icon: '🛠️', color: 'bg-orange-100 text-orange-700' },
        'PREDICTIVE': { label: 'Prédictive', icon: '📊', color: 'bg-purple-100 text-purple-700' }
    };

    const STATUT_LABELS = {
        'PLANIFIEE': { label: 'Planifiée', icon: '📅', color: 'bg-gray-100 text-gray-700' },
        'EN_COURS': { label: 'En cours', icon: '⚙️', color: 'bg-yellow-100 text-yellow-700' },
        'TERMINEE': { label: 'Terminée', icon: '✅', color: 'bg-green-100 text-green-700' },
        'REPORTEE': { label: 'Reportée', icon: '⏰', color: 'bg-red-100 text-red-700' },
        'ANNULEE': { label: 'Annulée', icon: '❌', color: 'bg-gray-300 text-gray-500' }
    };

    const fetchData = async () => {
        try {
            setLoading(true);
            const data = await maintenancesService.getById(id);
            setMaintenance(data);
            const bienData = await biensService.getById(data.id_bien);
            setBien(bienData);
        } catch (err) {
            console.error('Erreur chargement:', err);
            setError('Impossible de charger la maintenance');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [id]);

    const handleDemarrer = async () => {
        try {
            await maintenancesService.demarrer(id);
            fetchData();
        } catch (err) {
            alert(err.response?.data?.detail || 'Erreur lors du démarrage');
        }
    };

    const handleTerminer = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await maintenancesService.terminer(id, {
                rapport: terminerData.rapport,
                cout: parseFloat(terminerData.cout),
                pieces_remplacees: terminerData.pieces_remplacees
            });
            setShowTerminerForm(false);
            fetchData();
        } catch (err) {
            alert(err.response?.data?.detail || 'Erreur lors de la clôture');
        } finally {
            setSubmitting(false);
        }
    };

    const handleAnnuler = async () => {
        if (window.confirm('Annuler cette maintenance ?')) {
            try {
                await maintenancesService.annuler(id);
                fetchData();
            } catch (err) {
                alert(err.response?.data?.detail || 'Erreur');
            }
        }
    };

    if (loading) {
        return <div className="text-center py-12">Chargement...</div>;
    }

    if (error || !maintenance) {
        return <div className="text-center py-12 text-red-500">{error || 'Maintenance non trouvée'}</div>;
    }

    const typeInfo = TYPE_LABELS[maintenance.type_maintenance] || TYPE_LABELS.PREVENTIVE;
    const statutInfo = STATUT_LABELS[maintenance.statut] || STATUT_LABELS.PLANIFIEE;
    const isTechnicien = user?.role?.nom === 'TECHNICIEN';

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold">🔧 Maintenance #{maintenance.id_maintenance}</h1>
                    <p className="text-sm text-gray-500 mt-1">{maintenance.description}</p>
                </div>
                <button onClick={() => navigate('/maintenances/planning')} className="text-gray-500 hover:text-gray-700">← Retour</button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white rounded-lg border p-6">
                        <h2 className="text-lg font-semibold mb-4">Informations générales</h2>
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className="text-xs text-gray-500">Type</label><p className="font-medium">{typeInfo.icon} {typeInfo.label}</p></div>
                            <div><label className="text-xs text-gray-500">Statut</label><p className="font-medium"><span className={`px-2 py-0.5 rounded-full text-xs ${statutInfo.color}`}>{statutInfo.icon} {statutInfo.label}</span></p></div>
                            <div><label className="text-xs text-gray-500">Bien concerné</label><p className="font-medium">{bien?.marque || bien?.fabricant} {bien?.modele || ''}</p></div>
                            <div><label className="text-xs text-gray-500">Technicien</label><p className="font-medium">{maintenance.technicien_nom || `ID: ${maintenance.id_technicien}`}</p></div>
                            <div><label className="text-xs text-gray-500">Date planifiée</label><p className="font-medium">{formatDate(maintenance.date_planifiee)}</p></div>
                            {maintenance.date_debut_reelle && <div><label className="text-xs text-gray-500">Début réel</label><p className="font-medium">{formatDate(maintenance.date_debut_reelle)}</p></div>}
                            {maintenance.date_fin_reelle && <div><label className="text-xs text-gray-500">Fin réelle</label><p className="font-medium">{formatDate(maintenance.date_fin_reelle)}</p></div>}
                            {maintenance.periodicite_jours && <div><label className="text-xs text-gray-500">Périodicité</label><p className="font-medium">Tous les {maintenance.periodicite_jours} jours</p></div>}
                            {maintenance.cout > 0 && <div><label className="text-xs text-gray-500">Coût</label><p className="font-medium text-primary-600">{formatPrice(maintenance.cout)}</p></div>}
                        </div>
                    </div>

                    {maintenance.observation && (
                        <div className="bg-gray-50 rounded-lg border p-4">
                            <h3 className="font-medium mb-2">📝 Observations</h3>
                            <p className="text-sm text-gray-600">{maintenance.observation}</p>
                        </div>
                    )}

                    {maintenance.rapport && (
                        <div className="bg-gray-50 rounded-lg border p-4">
                            <h3 className="font-medium mb-2">📄 Rapport d'intervention</h3>
                            <p className="text-sm text-gray-600 whitespace-pre-wrap">{maintenance.rapport}</p>
                            {maintenance.pieces_remplacees && (
                                <div className="mt-3 pt-3 border-t"><strong>Pièces remplacées:</strong><p className="text-sm text-gray-600 mt-1">{maintenance.pieces_remplacees}</p></div>
                            )}
                        </div>
                    )}
                </div>

                <div className="space-y-4">
                    {maintenance.statut === 'PLANIFIEE' && isTechnicien && (
                        <button onClick={handleDemarrer} className="w-full py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">▶️ Démarrer l'intervention</button>
                    )}
                    {maintenance.statut === 'EN_COURS' && isTechnicien && (
                        <button onClick={() => setShowTerminerForm(true)} className="w-full py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">✅ Terminer l'intervention</button>
                    )}
                    {maintenance.statut === 'PLANIFIEE' && isTechnicien && (
                        <button onClick={handleAnnuler} className="w-full py-2 bg-red-500 text-white rounded-lg hover:bg-red-600">❌ Annuler la maintenance</button>
                    )}
                    <div className="bg-gray-50 rounded-lg border p-4 text-center">
                        <div className="text-2xl font-bold text-primary-500">{maintenance.cout > 0 ? formatPrice(maintenance.cout) : 'Non facturé'}</div>
                        <div className="text-xs text-gray-500">Coût total</div>
                    </div>
                </div>
            </div>

            {showTerminerForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl p-6 w-full max-w-lg">
                        <h3 className="text-xl font-semibold mb-4">Clôturer l'intervention</h3>
                        <form onSubmit={handleTerminer} className="space-y-4">
                            <div><label className="block font-medium mb-1">Rapport *</label><textarea value={terminerData.rapport} onChange={(e) => setTerminerData({...terminerData, rapport: e.target.value})} required rows={3} className="w-full px-3 py-2 border rounded-lg"/></div>
                            <div><label className="block font-medium mb-1">Coût total *</label><input type="number" step="0.01" value={terminerData.cout} onChange={(e) => setTerminerData({...terminerData, cout: e.target.value})} required className="w-full px-3 py-2 border rounded-lg"/></div>
                            <div><label className="block font-medium mb-1">Pièces remplacées</label><textarea value={terminerData.pieces_remplacees} onChange={(e) => setTerminerData({...terminerData, pieces_remplacees: e.target.value})} rows={2} className="w-full px-3 py-2 border rounded-lg" placeholder="Liste des pièces remplacées"/></div>
                            <div className="flex justify-end gap-3"><button type="button" onClick={() => setShowTerminerForm(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Annuler</button><button type="submit" disabled={submitting} className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">{submitting ? 'Validation...' : 'Valider'}</button></div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FicheMaintenance;