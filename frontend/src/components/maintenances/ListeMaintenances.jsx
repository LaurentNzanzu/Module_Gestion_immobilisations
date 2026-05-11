import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { maintenancesService } from '../../services/maintenances';
import { biensService } from '../../services/biens';
import { useAuth } from '../../hooks/useAuth';
import { formatDate, formatPrice } from '../../utils/formatters';

const ListeMaintenances = () => {
    const navigate = useNavigate();
    const { bienId } = useParams();
    const { user } = useAuth();
    const [maintenances, setMaintenances] = useState([]);
    const [bien, setBien] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [statutFilter, setStatutFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');
    const [anneeFilter, setAnneeFilter] = useState(new Date().getFullYear());
    const [stats, setStats] = useState(null);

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

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            let maintenancesData = [];
            
            if (bienId) {
                const bienData = await biensService.getById(bienId);
                setBien(bienData);
                maintenancesData = await maintenancesService.getByBienId(bienId);
            } else {
                const aVenir = await maintenancesService.getAVenir(365);
                const enRetard = await maintenancesService.getEnRetard();
                const allMaints = [...aVenir, ...enRetard];
                const uniqueMap = new Map();
                allMaints.forEach(m => uniqueMap.set(m.id_maintenance, m));
                maintenancesData = Array.from(uniqueMap.values());
            }
            
            setMaintenances(maintenancesData);
            const statsData = await maintenancesService.getStatistiques(anneeFilter);
            setStats(statsData);
        } catch (err) {
            console.error('Erreur chargement maintenances:', err);
            setError('Impossible de charger les maintenances');
        } finally {
            setLoading(false);
        }
    }, [bienId, anneeFilter]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const getFilteredMaintenances = () => {
        let filtered = [...maintenances];
        
        if (statutFilter !== 'all') {
            filtered = filtered.filter(m => m.statut === statutFilter);
        }
        if (typeFilter !== 'all') {
            filtered = filtered.filter(m => m.type_maintenance === typeFilter);
        }
        if (anneeFilter) {
            filtered = filtered.filter(m => {
                const date = new Date(m.date_planifiee);
                return date.getFullYear() === anneeFilter;
            });
        }
        
        filtered.sort((a, b) => new Date(b.date_planifiee) - new Date(a.date_planifiee));
        return filtered;
    };

    const getStatutCount = (statut) => {
        return maintenances.filter(m => m.statut === statut).length;
    };

    const getTypeCount = (type) => {
        return maintenances.filter(m => m.type_maintenance === type).length;
    };

    const getCoutTotal = () => {
        return maintenances.reduce((sum, m) => sum + (m.cout || 0), 0);
    };

    const handleExport = () => {
        const data = getFilteredMaintenances();
        const headers = ['ID', 'Bien', 'Type', 'Statut', 'Date planifiée', 'Date début', 'Date fin', 'Coût', 'Description'];
        const rows = data.map(m => [
            m.id_maintenance,
            m.bien_designation || m.id_bien,
            TYPE_LABELS[m.type_maintenance]?.label || m.type_maintenance,
            STATUT_LABELS[m.statut]?.label || m.statut,
            new Date(m.date_planifiee).toLocaleDateString('fr-FR'),
            m.date_debut_reelle ? new Date(m.date_debut_reelle).toLocaleDateString('fr-FR') : '-',
            m.date_fin_reelle ? new Date(m.date_fin_reelle).toLocaleDateString('fr-FR') : '-',
            m.cout || 0,
            `"${m.description?.replace(/"/g, '""') || ''}"`
        ]);
        
        const csv = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.setAttribute('download', `maintenances_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const handlePrint = () => {
        window.print();
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
                <span className="ml-2 text-gray-500">Chargement...</span>
            </div>
        );
    }

    const filteredMaintenances = getFilteredMaintenances();
    const coutTotal = getCoutTotal();

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold">
                        {bienId ? `Historique des maintenances - ${bien?.marque || bien?.fabricant || ''} ${bien?.modele || ''}` : 'Liste des maintenances'}
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        {bienId ? 'Toutes les interventions réalisées sur ce bien' : 'Historique complet de toutes les maintenances'}
                    </p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={handleExport}
                        className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center gap-2"
                    >
                        📥 Exporter CSV
                    </button>
                    <button
                        onClick={handlePrint}
                        className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 flex items-center gap-2"
                    >
                        🖨️ Imprimer
                    </button>
                </div>
            </div>

            {stats && !bienId && (
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    <div className="bg-white p-4 rounded-lg border text-center shadow-sm">
                        <div className="text-2xl font-bold text-primary-500">{stats.total_maintenances || 0}</div>
                        <div className="text-xs text-gray-500">Total interventions</div>
                    </div>
                    <div className="bg-white p-4 rounded-lg border text-center shadow-sm">
                        <div className="text-2xl font-bold text-green-500">{stats.taux_realisation || 0}%</div>
                        <div className="text-xs text-gray-500">Taux réalisation</div>
                    </div>
                    <div className="bg-white p-4 rounded-lg border text-center shadow-sm">
                        <div className="text-2xl font-bold text-orange-500">{stats.alertes || 0}</div>
                        <div className="text-xs text-gray-500">En retard</div>
                    </div>
                    <div className="bg-white p-4 rounded-lg border text-center shadow-sm">
                        <div className="text-2xl font-bold text-blue-500">{stats.par_type?.PREVENTIVE || 0}</div>
                        <div className="text-xs text-gray-500">Préventives</div>
                    </div>
                    <div className="bg-white p-4 rounded-lg border text-center shadow-sm">
                        <div className="text-2xl font-bold text-purple-500">{stats.par_type?.CORRECTIVE || 0}</div>
                        <div className="text-xs text-gray-500">Correctives</div>
                    </div>
                </div>
            )}

            <div className="bg-white p-4 rounded-lg border">
                <div className="flex flex-wrap gap-4 items-center justify-between">
                    <div className="flex flex-wrap gap-2">
                        <div>
                            <label className="text-xs text-gray-500 block mb-1">Statut</label>
                            <select
                                value={statutFilter}
                                onChange={(e) => setStatutFilter(e.target.value)}
                                className="px-3 py-1 border border-gray-300 rounded-lg text-sm"
                            >
                                <option value="all">Tous statuts</option>
                                <option value="PLANIFIEE">📅 Planifiée ({getStatutCount('PLANIFIEE')})</option>
                                <option value="EN_COURS">⚙️ En cours ({getStatutCount('EN_COURS')})</option>
                                <option value="TERMINEE">✅ Terminée ({getStatutCount('TERMINEE')})</option>
                                <option value="REPORTEE">⏰ Reportée ({getStatutCount('REPORTEE')})</option>
                                <option value="ANNULEE">❌ Annulée ({getStatutCount('ANNULEE')})</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs text-gray-500 block mb-1">Type</label>
                            <select
                                value={typeFilter}
                                onChange={(e) => setTypeFilter(e.target.value)}
                                className="px-3 py-1 border border-gray-300 rounded-lg text-sm"
                            >
                                <option value="all">Tous types</option>
                                <option value="PREVENTIVE">🔧 Préventive ({getTypeCount('PREVENTIVE')})</option>
                                <option value="CORRECTIVE">🛠️ Corrective ({getTypeCount('CORRECTIVE')})</option>
                                <option value="PREDICTIVE">📊 Prédictive ({getTypeCount('PREDICTIVE')})</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs text-gray-500 block mb-1">Année</label>
                            <select
                                value={anneeFilter}
                                onChange={(e) => setAnneeFilter(parseInt(e.target.value))}
                                className="px-3 py-1 border border-gray-300 rounded-lg text-sm"
                            >
                                <option value={2023}>2023</option>
                                <option value={2024}>2024</option>
                                <option value={2025}>2025</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <div className="text-sm font-medium">
                            Coût total: <span className="text-primary-500 font-bold">{formatPrice(coutTotal)}</span>
                        </div>
                    </div>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg border border-red-200">
                    {error}
                </div>
            )}

            {filteredMaintenances.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-lg">
                    <p className="text-gray-500">Aucune maintenance trouvée</p>
                    {user?.role?.nom === 'TECHNICIEN' && bienId && (
                        <button
                            onClick={() => navigate(`/maintenances/planifier?bien_id=${bienId}`)}
                            className="text-primary-500 mt-2 inline-block"
                        >
                            Planifier une maintenance →
                        </button>
                    )}
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead className="bg-gray-50 border-b">
                            <tr>
                                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                                {!bienId && <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Bien</th>}
                                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Date planifiée</th>
                                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Période intervention</th>
                                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Coût</th>
                                <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredMaintenances.map(m => {
                                const typeInfo = TYPE_LABELS[m.type_maintenance] || TYPE_LABELS.PREVENTIVE;
                                const statutInfo = STATUT_LABELS[m.statut] || STATUT_LABELS.PLANIFIEE;
                                return (
                                    <tr 
                                        key={m.id_maintenance} 
                                        className="hover:bg-gray-50 cursor-pointer transition-colors"
                                        onClick={() => navigate(`/maintenances/${m.id_maintenance}`)}
                                    >
                                        <td className="px-4 py-3 text-sm font-mono text-gray-500">#{m.id_maintenance}</td>
                                        {!bienId && (
                                            <td className="px-4 py-3 text-sm">
                                                {m.bien_designation || `Bien #${m.id_bien}`}
                                            </td>
                                        )}
                                        <td className="px-4 py-3">
                                            <span className={`text-xs px-2 py-0.5 rounded-full ${typeInfo.color}`}>
                                                {typeInfo.icon} {typeInfo.label}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`text-xs px-2 py-0.5 rounded-full ${statutInfo.color}`}>
                                                {statutInfo.icon} {statutInfo.label}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-sm">{formatDate(m.date_planifiee)}</td>
                                        <td className="px-4 py-3 text-sm">
                                            {m.date_debut_reelle && (
                                                <div className="text-gray-600">▶️ {formatDate(m.date_debut_reelle)}</div>
                                            )}
                                            {m.date_fin_reelle && (
                                                <div className="text-gray-600">✅ {formatDate(m.date_fin_reelle)}</div>
                                            )}
                                            {!m.date_debut_reelle && m.statut === 'PLANIFIEE' && (
                                                <div className="text-gray-400">Non débutée</div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-sm font-medium">{formatPrice(m.cout)}</td>
                                        <td className="px-4 py-3 text-center">
                                            <div className="flex justify-center gap-1">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        navigate(`/maintenances/${m.id_maintenance}`);
                                                    }}
                                                    className="p-1 text-blue-500 hover:bg-blue-50 rounded"
                                                    title="Voir détails"
                                                >
                                                    👁️
                                                </button>
                                                {m.statut === 'PLANIFIEE' && (
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            navigate(`/maintenances/${m.id_maintenance}/modifier`);
                                                        }}
                                                        className="p-1 text-amber-500 hover:bg-amber-50 rounded"
                                                        title="Modifier"
                                                    >
                                                        ✏️
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default ListeMaintenances;