import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { pannesService } from '../../services/pannes';
import { biensService } from '../../services/biens';
import { useAuth } from '../../hooks/useAuth';
import { formatDate, formatPrice } from '../../utils/formatters';

const ListePannes = () => {
    const navigate = useNavigate();
    const { bienId } = useParams();
    const { user } = useAuth();
    
    const [pannes, setPannes] = useState([]);
    const [bien, setBien] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [statutFilter, setStatutFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');
    const [prioriteFilter, setPrioriteFilter] = useState('all');

    const STATUT_LABELS = {
        'DECLAREE': { label: 'Déclarée', icon: '📋', color: 'bg-gray-100 text-gray-700' },
        'DIAGNOSTIQUEE': { label: 'Diagnostiquée', icon: '🔍', color: 'bg-blue-100 text-blue-700' },
        'EN_ATTENTE_PIECES': { label: 'Attente pièces', icon: '⏳', color: 'bg-yellow-100 text-yellow-700' },
        'EN_VALIDATION': { label: 'En validation', icon: '📝', color: 'bg-purple-100 text-purple-700' },
        'EN_COURS': { label: 'En cours', icon: '⚙️', color: 'bg-orange-100 text-orange-700' },
        'TERMINEE': { label: 'Terminée', icon: '✅', color: 'bg-green-100 text-green-700' },
        'ANNULEE': { label: 'Annulée', icon: '❌', color: 'bg-red-100 text-red-700' }
    };

    const TYPE_LABELS = {
        'MECANIQUE': { label: 'Mécanique', icon: '🔧', color: 'bg-blue-100 text-blue-700' },
        'ELECTRIQUE': { label: 'Électrique', icon: '⚡', color: 'bg-yellow-100 text-yellow-700' },
        'ELECTRONIQUE': { label: 'Électronique', icon: '💻', color: 'bg-purple-100 text-purple-700' },
        'LOGICIELLE': { label: 'Logicielle', icon: '📀', color: 'bg-green-100 text-green-700' },
        'STRUCTURELLE': { label: 'Structurelle', icon: '🏗️', color: 'bg-orange-100 text-orange-700' },
        'AUTRE': { label: 'Autre', icon: '📦', color: 'bg-gray-100 text-gray-700' }
    };

    const PRIORITE_LABELS = {
        'BASSE': { label: 'Basse', icon: '🟢', color: 'bg-green-100 text-green-700' },
        'MOYENNE': { label: 'Moyenne', icon: '🟡', color: 'bg-yellow-100 text-yellow-700' },
        'HAUTE': { label: 'Haute', icon: '🟠', color: 'bg-orange-100 text-orange-700' },
        'CRITIQUE': { label: 'Critique', icon: '🔴', color: 'bg-red-100 text-red-700' }
    };

    const fetchPannes = useCallback(async () => {
        try {
            setLoading(true);
            let data;
            
            if (bienId) {
                const bienData = await biensService.getById(bienId);
                setBien(bienData);
                data = await pannesService.getByBienId(bienId);
            } else {
                const isTechnicien = user?.roles?.some(r => r.toUpperCase() === 'TECHNICIEN');
                if (isTechnicien) {
                    data = await pannesService.getMesPannes();
                } else {
                    data = await pannesService.getActives();
                }
            }
            
            setPannes(data || []);
        } catch (err) {
            console.error('Erreur chargement pannes:', err);
            setError('Impossible de charger les pannes');
        } finally {
            setLoading(false);
        }
    }, [bienId]);

    useEffect(() => {
        fetchPannes();
    }, [fetchPannes]);

    const getFilteredPannes = () => {
        let filtered = [...pannes];
        
        if (statutFilter !== 'all') {
            filtered = filtered.filter(p => p.statut === statutFilter);
        }
        if (typeFilter !== 'all') {
            filtered = filtered.filter(p => p.type_panne === typeFilter);
        }
        if (prioriteFilter !== 'all') {
            filtered = filtered.filter(p => p.priorite === prioriteFilter);
        }
        
        filtered.sort((a, b) => new Date(b.date_declaration) - new Date(a.date_declaration));
        return filtered;
    };

    const getStatutCount = (statut) => {
        return pannes.filter(p => p.statut === statut).length;
    };

    const getCoutTotal = () => {
        return pannes.reduce((sum, p) => sum + (p.cout_total_reparation || 0), 0);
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

    const filteredPannes = getFilteredPannes();
    const coutTotal = getCoutTotal();

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold">
                        {bienId ? `Historique des pannes - ${bien?.marque || bien?.fabricant || ''} ${bien?.modele || ''}` : 'Liste des pannes'}
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        {bienId ? 'Toutes les pannes déclarées sur ce bien' : 'Suivi des incidents et interventions'}
                    </p>
                </div>
                <button
                    onClick={handlePrint}
                    className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 flex items-center gap-2"
                >
                    🖨️ Imprimer
                </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <div className="bg-white p-4 rounded-lg border text-center shadow-sm">
                    <div className="text-2xl font-bold text-primary-500">{pannes.length}</div>
                    <div className="text-xs text-gray-500">Total pannes</div>
                </div>
                <div className="bg-white p-4 rounded-lg border text-center shadow-sm">
                    <div className="text-2xl font-bold text-orange-500">{getStatutCount('EN_COURS')}</div>
                    <div className="text-xs text-gray-500">En cours</div>
                </div>
                <div className="bg-white p-4 rounded-lg border text-center shadow-sm">
                    <div className="text-2xl font-bold text-red-500">{getStatutCount('CRITIQUE')}</div>
                    <div className="text-xs text-gray-500">Critiques</div>
                </div>
                <div className="bg-white p-4 rounded-lg border text-center shadow-sm">
                    <div className="text-2xl font-bold text-green-500">{getStatutCount('TERMINEE')}</div>
                    <div className="text-xs text-gray-500">Terminées</div>
                </div>
                <div className="bg-white p-4 rounded-lg border text-center shadow-sm">
                    <div className="text-2xl font-bold text-primary-500">{formatPrice(coutTotal)}</div>
                    <div className="text-xs text-gray-500">Coût total</div>
                </div>
            </div>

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
                                <option value="DECLAREE">📋 Déclarée ({getStatutCount('DECLAREE')})</option>
                                <option value="DIAGNOSTIQUEE">🔍 Diagnostiquée ({getStatutCount('DIAGNOSTIQUEE')})</option>
                                <option value="EN_ATTENTE_PIECES">⏳ Attente pièces ({getStatutCount('EN_ATTENTE_PIECES')})</option>
                                <option value="EN_VALIDATION">📝 En validation ({getStatutCount('EN_VALIDATION')})</option>
                                <option value="EN_COURS">⚙️ En cours ({getStatutCount('EN_COURS')})</option>
                                <option value="TERMINEE">✅ Terminée ({getStatutCount('TERMINEE')})</option>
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
                                <option value="MECANIQUE">🔧 Mécanique</option>
                                <option value="ELECTRIQUE">⚡ Électrique</option>
                                <option value="ELECTRONIQUE">💻 Électronique</option>
                                <option value="LOGICIELLE">📀 Logicielle</option>
                                <option value="STRUCTURELLE">🏗️ Structurelle</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs text-gray-500 block mb-1">Priorité</label>
                            <select
                                value={prioriteFilter}
                                onChange={(e) => setPrioriteFilter(e.target.value)}
                                className="px-3 py-1 border border-gray-300 rounded-lg text-sm"
                            >
                                <option value="all">Toutes priorités</option>
                                <option value="BASSE">🟢 Basse</option>
                                <option value="MOYENNE">🟡 Moyenne</option>
                                <option value="HAUTE">🟠 Haute</option>
                                <option value="CRITIQUE">🔴 Critique</option>
                            </select>
                        </div>
                    </div>
                    <div className="text-sm font-medium">
                        Coût total des réparations: <span className="text-primary-500 font-bold">{formatPrice(coutTotal)}</span>
                    </div>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg border border-red-200">
                    {error}
                </div>
            )}

            {filteredPannes.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-lg">
                    <p className="text-gray-500">Aucune panne trouvée</p>
                    {user?.roles?.some(r => r.toUpperCase() === 'TECHNICIEN') && (
                        <button
                            onClick={() => navigate('/pannes/declarer')}
                            className="text-primary-500 mt-2 inline-block"
                        >
                            Déclarer une panne →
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
                                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Priorité</th>
                                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Date déclaration</th>
                                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Coût</th>
                                <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredPannes.map(p => {
                                const typeInfo = TYPE_LABELS[p.type_panne] || TYPE_LABELS.AUTRE;
                                const statutInfo = STATUT_LABELS[p.statut] || STATUT_LABELS.DECLAREE;
                                const prioriteInfo = PRIORITE_LABELS[p.priorite] || PRIORITE_LABELS.MOYENNE;
                                return (
                                    <tr 
                                        key={p.id_panne} 
                                        className="hover:bg-gray-50 cursor-pointer transition-colors"
                                        onClick={() => navigate(`/pannes/${p.id_panne}`)}
                                    >
                                        <td className="px-4 py-3 text-sm font-mono text-gray-500">#{p.id_panne}</td>
                                        {!bienId && (
                                            <td className="px-4 py-3 text-sm">
                                                {p.bien_designation || `Bien #${p.id_bien}`}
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
                                        <td className="px-4 py-3">
                                            <span className={`text-xs px-2 py-0.5 rounded-full ${prioriteInfo.color}`}>
                                                {prioriteInfo.icon} {prioriteInfo.label}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-sm">{formatDate(p.date_declaration)}</td>
                                        <td className="px-4 py-3 text-sm font-medium">{formatPrice(p.cout_total_reparation)}</td>
                                        <td className="px-4 py-3 text-center">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    navigate(`/pannes/${p.id_panne}`);
                                                }}
                                                className="p-1 text-blue-500 hover:bg-blue-50 rounded"
                                                title="Voir détails"
                                            >
                                                👁️
                                            </button>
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

export default ListePannes;