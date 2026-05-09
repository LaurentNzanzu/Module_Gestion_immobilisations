import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { pannesService } from '../../services/pannes';
import { useAuth } from '../../hooks/useAuth';

const MesPannes = () => {
  const [pannes, setPannes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const { user } = useAuth();

  const STATUT_COLORS = {
    'DECLAREE': { label: '📋 Déclarée', color: 'bg-gray-100 text-gray-700' },
    'DIAGNOSTIQUEE': { label: '🔍 Diagnostiquée', color: 'bg-blue-100 text-blue-700' },
    'EN_ATTENTE_PIECES': { label: ' Attente pièces', color: 'bg-yellow-100 text-yellow-700' },
    'EN_VALIDATION': { label: ' En validation', color: 'bg-purple-100 text-purple-700' },
    'EN_COURS': { label: '️ En cours', color: 'bg-orange-100 text-orange-700' },
    'TERMINEE': { label: '✅ Terminée', color: 'bg-green-100 text-green-700' },
    'ANNULEE': { label: '❌ Annulée', color: 'bg-red-100 text-red-700' }
  };

  const fetchPannes = async () => {
    try {
      setLoading(true);
      const data = await pannesService.getMesPannes(filter === 'all' ? null : filter);
      setPannes(data);
    } catch (err) {
      console.error('Erreur chargement pannes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPannes(); }, [filter]);

  if (loading) return <div className="text-center py-12">Chargement de vos interventions...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">🔧 Mes interventions</h1>
        <Link to="/pannes/declarer" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
          + Nouvelle panne
        </Link>
      </div>

      {/* Filtres */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'DECLAREE', 'DIAGNOSTIQUEE', 'EN_ATTENTE_PIECES', 'EN_VALIDATION', 'EN_COURS', 'TERMINEE'].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1 rounded-full text-sm ${filter === s ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            {s === 'all' ? 'Toutes' : STATUT_COLORS[s]?.label || s}
          </button>
        ))}
      </div>

      {pannes.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <p className="text-gray-500">Aucune intervention pour le moment</p>
          <Link to="/pannes/declarer" className="text-blue-600 mt-2 inline-block">Déclarer une panne →</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {pannes.map(panne => {
            const statutInfo = STATUT_COLORS[panne.statut] || { label: panne.statut, color: 'bg-gray-100 text-gray-700' };
            return (
              <Link key={panne.id_panne} to={`/pannes/${panne.id_panne}`} className="block bg-white border rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold">Panne #{panne.id_panne}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${statutInfo.color}`}>{statutInfo.label}</span>
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2">{panne.description}</p>
                    <div className="flex gap-4 mt-2 text-xs text-gray-400">
                      <span>📅 {new Date(panne.date_declaration).toLocaleDateString('fr-FR')}</span>
                      <span> {panne.cout_total_reparation?.toLocaleString()} FCFA</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs px-2 py-1 rounded bg-gray-100">{panne.type_panne}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MesPannes;