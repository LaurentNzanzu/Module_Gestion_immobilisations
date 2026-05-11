import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { maintenancesService } from '../../services/maintenances';
import { formatDate, formatPrice } from '../../utils/formatters';
import { useAuth } from '../../hooks/useAuth';

const AlertesMaintenance = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [alertes, setAlertes] = useState([]);
    const [maintenancesRetard, setMaintenancesRetard] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedAlerte, setSelectedAlerte] = useState(null);
    const [showReporterForm, setShowReporterForm] = useState(false);
    const [reportData, setReportData] = useState({ nouvelle_date: '', motif: '' });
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

    const fetchAlertes = useCallback(async () => {
        try {
            setLoading(true);
            const [aVenir, enRetard] = await Promise.all([
                maintenancesService.getAVenir(7),
                maintenancesService.getEnRetard()
            ]);
            setAlertes(aVenir || []);
            setMaintenancesRetard(enRetard || []);
        } catch (err) {
            console.error('Erreur chargement alertes:', err);
            setError('Impossible de charger les alertes');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAlertes();
        const interval = setInterval(fetchAlertes, 60000);
        return () => clearInterval(interval);
    }, [fetchAlertes]);

    const calculerJoursRestants = (datePlanifiee) => {
        const diff = new Date(datePlanifiee) - new Date();
        return Math.ceil(diff / (1000 * 60 * 60 * 24));
    };

    const getLevel = (jours) => {
        if (jours < 0) return { level: 'critical', text: 'CRITIQUE', bg: 'bg-red-100 text-red-700' };
        if (jours === 0) return { level: 'urgent', text: 'URGENT', bg: 'bg-orange-100 text-orange-700' };
        if (jours <= 2) return { level: 'high', text: 'ÉLEVÉE', bg: 'bg-yellow-100 text-yellow-700' };
        if (jours <= 5) return { level: 'medium', text: 'MOYENNE', bg: 'bg-blue-100 text-blue-700' };
        return { level: 'low', text: 'FAIBLE', bg: 'bg-green-100 text-green-700' };
    };

    const handleReporter = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await maintenancesService.reporter(selectedAlerte.id_maintenance, {
                nouvelle_date: new Date(reportData.nouvelle_date).toISOString(),
                motif: reportData.motif
            });
            setShowReporterForm(false);
            setSelectedAlerte(null);
            setReportData({ nouvelle_date: '', motif: '' });
            fetchAlertes();
        } catch (err) {
            let errorMsg = 'Erreur lors du report';
            if (err.response?.data?.detail) {
                errorMsg = err.response.data.detail;
            }
            setError(errorMsg);
        } finally {
            setSubmitting(false);
        }
    };

    const handleAnnuler = async (maintenance) => {
        if (window.confirm(`Annuler la maintenance "${maintenance.description}" ?`)) {
            try {
                await maintenancesService.annuler(maintenance.id_maintenance);
                fetchAlertes();
            } catch (err) {
                setError(err.response?.data?.detail || 'Erreur lors de l\'annulation');
            }
        }
    };

    const getTypeInfo = (type) => TYPE_LABELS[type] || TYPE_LABELS.PREVENTIVE;
    const getStatutInfo = (statut) => STATUT_LABELS[statut] || STATUT_LABELS.PLANIFIEE;

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
                <span className="ml-2 text-gray-500">Chargement des alertes...</span>
            </div>
        );
    }

    const totalAlertes = alertes.length + maintenancesRetard.length;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold">🔔 Alertes maintenances</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Surveillez les échéances et interventions en retard
                    </p>
                </div>
                <div className="bg-red-100 text-red-700 px-4 py-2 rounded-full">
                    {totalAlertes} alerte{totalAlertes > 1 ? 's' : ''}
                </div>
            </div>

            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg border border-red-200">
                    {error}
                </div>
            )}

            {maintenancesRetard.length > 0 && (
                <div className="space-y-3">
                    <h2 className="text-lg font-semibold text-red-600">🕐 En retard ({maintenancesRetard.length})</h2>
                    {maintenancesRetard.map(m => {
                        const typeInfo = getTypeInfo(m.type_maintenance);
                        const statutInfo = getStatutInfo(m.statut);
                        const joursRetard = Math.abs(calculerJoursRestants(m.date_planifiee));
                        return (
                            <div key={m.id_maintenance} className="bg-white border-l-4 border-red-500 rounded-lg shadow-sm p-4 hover:shadow-md transition-shadow">
                                <div className="flex flex-wrap justify-between items-start gap-3">
                                    <div className="flex-1" onClick={() => navigate(`/maintenances/${m.id_maintenance}`)}>
                                        <div className="flex items-center gap-2 flex-wrap mb-2">
                                            <span className={`text-xs px-2 py-0.5 rounded-full ${typeInfo.color}`}>
                                                {typeInfo.icon} {typeInfo.label}
                                            </span>
                                            <span className={`text-xs px-2 py-0.5 rounded-full ${statutInfo.color}`}>
                                                {statutInfo.icon} {statutInfo.label}
                                            </span>
                                            <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                                                Retard: {joursRetard} jour{joursRetard > 1 ? 's' : ''}
                                            </span>
                                        </div>
                                        <p className="font-medium">{m.description}</p>
                                        <p className="text-sm text-gray-500 mt-1">{m.bien_designation || `Bien #${m.id_bien}`}</p>
                                        <div className="flex gap-4 mt-2 text-xs text-gray-400">
                                            <span>📅 Prévue: {formatDate(m.date_planifiee)}</span>
                                            {m.cout > 0 && <span>💰 {formatPrice(m.cout)}</span>}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => {
                                                setSelectedAlerte(m);
                                                setReportData({ nouvelle_date: new Date().toISOString().slice(0, 16), motif: '' });
                                                setShowReporterForm(true);
                                            }}
                                            className="px-3 py-1 text-sm bg-amber-500 text-white rounded-lg hover:bg-amber-600"
                                        >
                                            Reporter
                                        </button>
                                        <button
                                            onClick={() => handleAnnuler(m)}
                                            className="px-3 py-1 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600"
                                        >
                                            Annuler
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {alertes.length > 0 && (
                <div className="space-y-3">
                    <h2 className="text-lg font-semibold text-amber-600">⏰ À venir (7 jours)</h2>
                    {alertes.map(m => {
                        const typeInfo = getTypeInfo(m.type_maintenance);
                        const statutInfo = getStatutInfo(m.statut);
                        const joursRestants = calculerJoursRestants(m.date_planifiee);
                        const level = getLevel(joursRestants);
                        return (
                            <div key={m.id_maintenance} className="bg-white border-l-4 border-amber-500 rounded-lg shadow-sm p-4 hover:shadow-md transition-shadow">
                                <div className="flex flex-wrap justify-between items-start gap-3">
                                    <div className="flex-1" onClick={() => navigate(`/maintenances/${m.id_maintenance}`)}>
                                        <div className="flex items-center gap-2 flex-wrap mb-2">
                                            <span className={`text-xs px-2 py-0.5 rounded-full ${typeInfo.color}`}>
                                                {typeInfo.icon} {typeInfo.label}
                                            </span>
                                            <span className={`text-xs px-2 py-0.5 rounded-full ${statutInfo.color}`}>
                                                {statutInfo.icon} {statutInfo.label}
                                            </span>
                                            <span className={`text-xs px-2 py-0.5 rounded-full ${level.bg}`}>
                                                {level.text}: {joursRestants} jour{joursRestants > 1 ? 's' : ''}
                                            </span>
                                        </div>
                                        <p className="font-medium">{m.description}</p>
                                        <p className="text-sm text-gray-500 mt-1">{m.bien_designation || `Bien #${m.id_bien}`}</p>
                                        <div className="flex gap-4 mt-2 text-xs text-gray-400">
                                            <span>📅 Prévue: {formatDate(m.date_planifiee)}</span>
                                            {m.cout > 0 && <span>💰 {formatPrice(m.cout)}</span>}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => {
                                                setSelectedAlerte(m);
                                                setReportData({ nouvelle_date: new Date().toISOString().slice(0, 16), motif: '' });
                                                setShowReporterForm(true);
                                            }}
                                            className="px-3 py-1 text-sm bg-amber-500 text-white rounded-lg hover:bg-amber-600"
                                        >
                                            Reporter
                                        </button>
                                        <button
                                            onClick={() => handleAnnuler(m)}
                                            className="px-3 py-1 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600"
                                        >
                                            Annuler
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {totalAlertes === 0 && !loading && (
                <div className="text-center py-12 bg-green-50 rounded-lg border border-green-200">
                    <div className="text-4xl mb-3">✅</div>
                    <p className="text-green-600 font-medium">Aucune alerte en cours</p>
                    <p className="text-sm text-green-500 mt-1">Toutes les maintenances sont à jour</p>
                </div>
            )}

            {showReporterForm && selectedAlerte && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        <h3 className="text-xl font-semibold mb-4">Reporter la maintenance</h3>
                        <p className="text-sm text-gray-500 mb-4">{selectedAlerte.description}</p>
                        
                        {error && (
                            <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>
                        )}

                        <form onSubmit={handleReporter} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Nouvelle date *
                                </label>
                                <input
                                    type="datetime-local"
                                    value={reportData.nouvelle_date}
                                    onChange={(e) => setReportData({ ...reportData, nouvelle_date: e.target.value })}
                                    required
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Motif du report
                                </label>
                                <textarea
                                    value={reportData.motif}
                                    onChange={(e) => setReportData({ ...reportData, motif: e.target.value })}
                                    rows={3}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    placeholder="Raison du report..."
                                />
                            </div>
                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowReporterForm(false);
                                        setSelectedAlerte(null);
                                        setError(null);
                                    }}
                                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50"
                                >
                                    {submitting ? 'Report en cours...' : 'Confirmer le report'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AlertesMaintenance;