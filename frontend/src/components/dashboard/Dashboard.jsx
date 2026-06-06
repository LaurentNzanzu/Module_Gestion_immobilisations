import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardService } from '../../services/dashboard';
import IADecisionWidget from './widgets/IADecisionWidget';
import AssistantWidget from '../ia/AssistantWidget';

const Dashboard = () => {
    const navigate = useNavigate();
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchSummary();
    }, []);

    const fetchSummary = async () => {
        try {
            setLoading(true);
            const data = await dashboardService.getSummary();
            setSummary(data);
        } catch (err) {
            console.error('Erreur chargement dashboard:', err);
            setError('Impossible de charger les données du tableau de bord');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                {error}
            </div>
        );
    }

    const typeLabels = {
        'vehicule': { label: 'Véhicules', icon: '🚗', color: 'blue' },
        'machine': { label: 'Machines', icon: '🏭', color: 'purple' },
        'ordinateur': { label: 'Ordinateurs', icon: '💻', color: 'green' }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">📊 Tableau de bord</h1>
                <p className="text-sm text-gray-500 mt-1">Vue d'ensemble du parc immobilier</p>
            </div>

            {/* Ligne 1 : KPI globaux */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">Total des biens enregistrés</p>
                            <p className="text-4xl font-bold text-gray-900 mt-2">{summary?.total_biens || 0}</p>
                        </div>
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-2xl">📦</span>
                        </div>
                    </div>
                </div>

                <div className={`bg-white rounded-xl shadow-sm border border-gray-200 p-6 ${summary?.pannes_en_cours > 0 ? 'border-red-200 bg-red-50/30' : ''}`}>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">Pannes en cours</p>
                            <p className={`text-4xl font-bold mt-2 ${summary?.pannes_en_cours > 0 ? 'text-red-600' : 'text-gray-900'}`}>
                                {summary?.pannes_en_cours || 0}
                            </p>
                        </div>
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${summary?.pannes_en_cours > 0 ? 'bg-red-100' : 'bg-gray-100'}`}>
                            <span className="text-2xl">🔧</span>
                        </div>
                    </div>
                    {summary?.pannes_en_cours > 0 && (
                        <p className="text-xs text-red-500 mt-2">⚠️ Interventions en cours ou en attente</p>
                    )}
                </div>
            </div>

            {/* Ligne 2 : Widget IA + Répartition */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <IADecisionWidget />
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <h2 className="text-lg font-semibold text-gray-800 mb-4">📋 Répartition du parc</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {Object.entries(typeLabels).map(([type, config]) => {
                            const count = summary?.statistiques_biens?.[type] || 0;
                            return (
                                <div key={type} className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                                    <div className="flex items-center gap-3">
                                        <div className="text-3xl">{config.icon}</div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-500">{config.label}</p>
                                            <p className="text-2xl font-bold text-gray-800">{count}</p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Ligne 3 : Footer info */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                <p className="text-xs text-gray-400 text-center">
                    Dernière mise à jour : {new Date().toLocaleDateString('fr-FR')} à {new Date().toLocaleTimeString('fr-FR')}
                </p>
            </div>

            {/* Assistant Widget flottant */}
            <AssistantWidget onFullPage={() => navigate('/ia/assistant')} />
        </div>
    );
};

export default Dashboard;