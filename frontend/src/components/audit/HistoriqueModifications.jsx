// components/audit/HistoriqueModifications.jsx
import React, { useState, useEffect } from 'react';
import { auditService } from '../../services/audit';
import { formatDate } from '../../utils/formatters';

const HistoriqueModifications = ({ table, idEnregistrement, onClose }) => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchHistorique = async () => {
            try {
                const data = await auditService.getHistoriqueEnregistrement(table, idEnregistrement);
                setLogs(data);
            } catch (err) {
                console.error('Erreur chargement historique:', err);
            } finally {
                setLoading(false);
            }
        };
        if (table && idEnregistrement) fetchHistorique();
    }, [table, idEnregistrement]);

    if (loading) return <div className="p-4 text-center">Chargement de l'historique...</div>;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[80vh] overflow-auto">
                <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
                    <h2 className="text-xl font-bold">
                        Historique des modifications - {table} #{idEnregistrement}
                    </h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
                </div>
                <div className="p-4">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-2 text-left">Date</th>
                                <th className="px-4 py-2 text-left">Utilisateur</th>
                                <th className="px-4 py-2 text-left">Action</th>
                                <th className="px-4 py-2 text-left">Anciennes valeurs</th>
                                <th className="px-4 py-2 text-left">Nouvelles valeurs</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.map(log => (
                                <tr key={log.id_log} className="border-t">
                                    <td className="px-4 py-2 text-sm">{formatDate(log.date_action)}</td>
                                    <td className="px-4 py-2 text-sm">{log.utilisateur_nom}</td>
                                    <td className="px-4 py-2">
                                        <span className={`text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700`}>
                                            {log.action}
                                        </span>
                                    </td>
                                    <td className="px-4 py-2 text-sm font-mono">
                                        <pre className="whitespace-pre-wrap">{JSON.stringify(log.anciennes_valeurs, null, 2)}</pre>
                                    </td>
                                    <td className="px-4 py-2 text-sm font-mono">
                                        <pre className="whitespace-pre-wrap">{JSON.stringify(log.nouvelles_valeurs, null, 2)}</pre>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default HistoriqueModifications;