import React, { useState, useEffect } from 'react';
import { auditService } from '../../services/audit';
import { formatDate } from '../../utils/formatters';

const JournalAudit = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ page: 1, page_size: 50 });
    const [total, setTotal] = useState(0);

    useEffect(() => {
        fetchLogs();
    }, [filters]);

    const fetchLogs = async () => {
        try {
            setLoading(true);
            const data = await auditService.getLogs(filters);
            setLogs(data.items);
            setTotal(data.total);
        } catch (err) {
            console.error('Erreur chargement audit:', err);
        } finally {
            setLoading(false);
        }
    };

    const getActionBadge = (action) => {
        const colors = {
            CREATE: 'bg-green-100 text-green-700',
            UPDATE: 'bg-blue-100 text-blue-700',
            DELETE: 'bg-red-100 text-red-700',
            LOGIN: 'bg-purple-100 text-purple-700',
            LOGOUT: 'bg-gray-100 text-gray-700',
            VALIDER: 'bg-emerald-100 text-emerald-700',
            REJETER: 'bg-rose-100 text-rose-700'
        };
        return colors[action] || 'bg-gray-100 text-gray-700';
    };

    if (loading) {
        return <div className="text-center py-12">Chargement du journal d'audit...</div>;
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold">📋 Journal d'audit</h1>
                <p className="text-sm text-gray-500 mt-1">
                    Traçabilité de toutes les actions du système
                </p>
            </div>

            {/* Filtres */}
            <div className="bg-white rounded-lg shadow-sm border p-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <input
                        type="text"
                        placeholder="Table (biens, pannes...)"
                        className="px-3 py-2 border rounded-lg"
                        onChange={(e) => setFilters({ ...filters, table: e.target.value, page: 1 })}
                    />
                    <select
                        className="px-3 py-2 border rounded-lg"
                        onChange={(e) => setFilters({ ...filters, action: e.target.value, page: 1 })}
                    >
                        <option value="">Toutes actions</option>
                        <option value="CREATE">CREATE</option>
                        <option value="UPDATE">UPDATE</option>
                        <option value="DELETE">DELETE</option>
                        <option value="LOGIN">LOGIN</option>
                        <option value="LOGOUT">LOGOUT</option>
                        <option value="VALIDER">VALIDER</option>
                        <option value="REJETER">REJETER</option>
                    </select>
                    <input
                        type="date"
                        className="px-3 py-2 border rounded-lg"
                        onChange={(e) => setFilters({ ...filters, date_debut: e.target.value, page: 1 })}
                    />
                    <button
                        onClick={() => setFilters({ page: 1, page_size: 50 })}
                        className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
                    >
                        Réinitialiser
                    </button>
                </div>
            </div>

            {/* Tableau */}
            <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 border-b">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Date</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Utilisateur</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Table</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Action</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Détails</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {logs.map((log) => (
                                <tr key={log.id_log} className="hover:bg-gray-50">
                                    <td className="px-4 py-3 text-sm">{formatDate(log.date_action)}</td>
                                    <td className="px-4 py-3 text-sm">{log.utilisateur_nom || 'Système'}</td>
                                    <td className="px-4 py-3 text-sm font-mono">{log.table_concernee}</td>
                                    <td className="px-4 py-3 text-center">
                                        <span className={`text-xs px-2 py-1 rounded-full ${getActionBadge(log.action)}`}>
                                            {log.action}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-sm">
                                        {log.id_enregistrement && `ID: ${log.id_enregistrement}`}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {total > filters.page_size && (
                    <div className="px-4 py-3 border-t flex justify-between items-center">
                        <span className="text-sm text-gray-500">Total: {total} entrées</span>
                        <div className="flex gap-2">
                            <button
                                disabled={filters.page === 1}
                                onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                                className="px-3 py-1 border rounded disabled:opacity-50"
                            >
                                Précédent
                            </button>
                            <span className="px-3 py-1">Page {filters.page}</span>
                            <button
                                disabled={filters.page * filters.page_size >= total}
                                onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                                className="px-3 py-1 border rounded disabled:opacity-50"
                            >
                                Suivant
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default JournalAudit;