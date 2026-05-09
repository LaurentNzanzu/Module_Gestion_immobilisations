import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { pannesService } from '../../services/pannes';
import { biensService } from '../../services/biens';
import { useAuth } from '../../hooks/useAuth';

const DeclarationPanne = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const bienIdFromUrl = searchParams.get('bien_id');
  const { user } = useAuth();

  const [bien, setBien] = useState(null);
  const [formData, setFormData] = useState({
    id_bien: bienIdFromUrl || '',
    type_panne: 'AUTRE',
    priorite: 'MOYENNE',
    description: '',
    diagnostic: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  const TYPES_PANNE = [
    { value: 'MECANIQUE', label: '🔧 Mécanique' },
    { value: 'ELECTRIQUE', label: '⚡ Électrique' },
    { value: 'ELECTRONIQUE', label: '💻 Électronique' },
    { value: 'LOGICIELLE', label: '📀 Logicielle' },
    { value: 'STRUCTURELLE', label: '🏗️ Structurelle' },
    { value: 'AUTRE', label: '📦 Autre' }
  ];

  const PRIORITES = [
    { value: 'BASSE', label: '🟢 Basse' },
    { value: 'MOYENNE', label: '🟡 Moyenne' },
    { value: 'HAUTE', label: '🟠 Haute' },
    { value: 'CRITIQUE', label: '🔴 Critique' }
  ];

  useEffect(() => {
    if (bienIdFromUrl) loadBien(bienIdFromUrl);
  }, [bienIdFromUrl]);

  const loadBien = async (id) => {
    try {
      const data = await biensService.getById(id);
      setBien(data);
      setFormData(prev => ({ ...prev, id_bien: id }));
    } catch (err) {
      setError("Bien non trouvé");
    }
  };

  const searchBiens = async (term) => {
    if (!term || term.length < 2) return;
    try {
      const response = await biensService.getAll({ search: term, limit: 10 });
      setSearchResults(response.biens || []);
    } catch (err) {
      console.error('Erreur recherche:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.id_bien || !formData.description || formData.description.length < 5) {
      setError("Veuillez remplir tous les champs obligatoires");
      return;
    }
    setLoading(true);
    try {
      await pannesService.create(formData);
      navigate('/pannes/mes-pannes');
    } catch (err) {
      setError(err.response?.data?.detail || "Erreur lors de la déclaration");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="text-gray-500 hover:text-gray-700">←</button>
        <h1 className="text-2xl font-bold">🚨 Déclarer une panne</h1>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border p-6 space-y-6">
        {/* Sélection du bien */}
        {!bien ? (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bien concerné *</label>
            <input
              type="text"
              placeholder="Scanner un QR code ou rechercher par désignation..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); searchBiens(e.target.value); }}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            {searchResults.length > 0 && (
              <div className="mt-2 border rounded-lg overflow-hidden">
                {searchResults.map(b => (
                  <button
                    key={b.id_bien}
                    type="button"
                    onClick={() => {
                      setBien(b);
                      setFormData(prev => ({ ...prev, id_bien: b.id_bien }));
                      setSearchResults([]);
                      setSearchTerm('');
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-gray-50 border-b last:border-b-0"
                  >
                    <div className="font-medium">{b.marque || b.fabricant} {b.modele || ''}</div>
                    <div className="text-xs text-gray-400">{b.type_bien} • {b.localisation}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-gray-50 p-4 rounded-lg border">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm text-gray-500">Bien concerné</p>
                <p className="font-medium">{bien.marque || bien.fabricant} {bien.modele || ''}</p>
                <p className="text-sm text-gray-400">{bien.type_bien} • {bien.localisation}</p>
              </div>
              <button type="button" onClick={() => { setBien(null); setFormData(prev => ({ ...prev, id_bien: '' })); }} className="text-sm text-red-500 hover:text-red-700">
                Changer
              </button>
            </div>
          </div>
        )}

        {/* Type de panne */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Type de panne *</label>
          <div className="grid grid-cols-2 gap-2">
            {TYPES_PANNE.map(type => (
              <button
                key={type.value}
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, type_panne: type.value }))}
                className={`px-3 py-2 rounded-lg border text-sm transition-all ${formData.type_panne === type.value ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-200 hover:border-gray-300'}`}
              >
                {type.label}
              </button>
            ))}
          </div>
        </div>

        {/* Priorité */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Priorité *</label>
          <div className="flex gap-2 flex-wrap">
            {PRIORITES.map(prio => (
              <button
                key={prio.value}
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, priorite: prio.value }))}
                className={`px-4 py-2 rounded-lg border text-sm transition-all ${formData.priorite === prio.value ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-200 hover:border-gray-300'}`}
              >
                {prio.label}
              </button>
            ))}
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description de la panne *</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            rows={4}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="Décrivez précisément le problème..."
          />
        </div>

        {/* Diagnostic */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Diagnostic préliminaire (optionnel)</label>
          <textarea
            value={formData.diagnostic}
            onChange={(e) => setFormData(prev => ({ ...prev, diagnostic: e.target.value }))}
            rows={3}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="Cause probable, observations techniques..."
          />
        </div>

        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg">{error}</div>}

        <div className="flex justify-end gap-3 pt-4 border-t">
          <button type="button" onClick={() => navigate(-1)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Annuler</button>
          <button type="submit" disabled={loading} className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
            {loading ? 'Déclaration en cours...' : '✅ Déclarer la panne'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default DeclarationPanne;