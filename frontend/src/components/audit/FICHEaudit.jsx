// components/audit/FICHEaudit.jsx
import React, { useState, useEffect } from 'react';
import { auditService } from '../../services/audit';
import { formatDate } from '../../utils/formatters';

const FICHEaudit = ({ logId, onClose }) => {
    const [log, setLog] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLog = async () => {
            try {
                const data = await auditService.getLogById(logId);
                setLog(data);
            } catch (err) {
                console.error('Erreur chargement fiche audit:', err);
            } finally {
                setLoading(false);
            }
        };
        if (logId) fetchLog();
    }, [logId]);

    if (loading) return <div className="p-4 text-center">Chargement de la fiche...</div>;
    if (!log) return <div className="p-4 text-red-500">Log non trouvé</div>;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl">
                <div className="border-b p-4 flex justify-between items-center">
                    <h2 className="text-xl font-bold">Détail de l'action #{log.id_log}</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
                </div>
                <div className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div><span className="font-semibold">Date :</span> {formatDate(log.date_action)}</div>
                        <div><span className="font-semibold">Utilisateur :</span> {log.utilisateur_nom || 'Système'}</div>
                        <div><span className="font-semibold">Table :</span> {log.table_concernee}</div>
                        <div><span className="font-semibold">Action :</span> 
                            <span className="ml-2 px-2 py-1 rounded-full text-xs bg-gray-100">{log.action}</span>
                        </div>
                        <div><span className="font-semibold">ID enregistrement :</span> {log.id_enregistrement}</div>
                        {log.ip_address && <div><span className="font-semibold">IP :</span> {log.ip_address}</div>}
                    </div>
                    {log.anciennes_valeurs && (
                        <div>
                            <span className="font-semibold">Anciennes valeurs :</span>
                            <pre className="bg-gray-100 p-2 rounded mt-1 text-sm">{JSON.stringify(log.anciennes_valeurs, null, 2)}</pre>
                        </div>
                    )}
                    {log.nouvelles_valeurs && (
                        <div>
                            <span className="font-semibold">Nouvelles valeurs :</span>
                            <pre className="bg-gray-100 p-2 rounded mt-1 text-sm">{JSON.stringify(log.nouvelles_valeurs, null, 2)}</pre>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default FICHEaudit;