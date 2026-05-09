import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { pannesService } from '../../services/pannes';
import { biensService } from '../../services/biens';
import { besoinsService } from '../../services/besoins';
import { useAuth } from '../../hooks/useAuth';
import { formatDate } from '../../utils/formatters';

const FichePanne = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [panne, setPanne] = useState(null);
  const [bien, setBien] = useState(null);
  const [besoins, setBesoins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('details');
  const [showDiagnostic, setShowDiagnostic] = useState(false);
  const [diagnosticText, setDiagnosticText] = useState('');
  const [updating, setUpdating] = useState(false);

  const STATUT_COLORS = {
    'DECLAREE': 'bg-gray-100 text-gray-700',
    'DIAGNOSTIQUEE': 'bg-blue-100 text-blue-700',
    'EN_ATTENTE_PIECES': 'bg-yellow-100 text-yellow-700',
    'EN_VALIDATION': 'bg-purple-100 text-purple-700',
    'EN_COURS': 'bg-orange-100 text-orange-700',
    'TERMINEE': 'bg-green-100 text-green-700',
    'ANNULEE': 'bg-red-100 text-red-700'
  };

  const TYPE_ICONS = {
    'MECANIQUE': '🔧',
    'ELECTRIQUE': '⚡',
    'ELECTRONIQUE': '💻',
    'LOGICIELLE': '📀',
    'STRUCTURELLE': '🏗️',
    'AUTRE': '📦'
  };

  useEffect(() => {
    fetchPanneDetails();
  }, [id]);

  const fetchPanneDetails = async () => {
    try {
      setLoading(true);
      const panneData = await pannesService.getById(id);
      setPanne(panneData);
      
      // Charger le bien associé
      const bienData = await biensService.getById(panneData.id_bien);
      setBien(bienData);
      
      // Charger les besoins associés
      const besoinsData = await besoinsService.getByPanneId(id);
      setBesoins(besoinsData);
      
      setDiagnosticText(panneData.diagnostic || '');
      setError(null);
    } catch (err) {
      console.error('Erreur chargement panne:', err);
      if (err.response?.status === 403) {
        setError('Vous n\'êtes pas autorisé à consulter cette panne');
      } else {
        setError('Impossible de charger les détails de la panne');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChangerStatut = async (nouveauStatut) => {
    if (!window.confirm(`Confirmer le changement de statut vers "${nouveauStatut}" ?`)) {
      return;
    }

    try {
      setUpdating(true);
      await pannesService.changerStatut(id, nouveauStatut);
      await fetchPanneDetails();
    } catch (err) {
      alert('Erreur lors du changement de statut');
      console.error(err);
    } finally {
      setUpdating(false);
    }
  };

  const handleSaveDiagnostic = async () => {
    try {
      setUpdating(true);
      await pannesService.update(id, { diagnostic: diagnosticText });
      await fetchPanneDetails();
      setShowDiagnostic(false);
    } catch (err) {
      alert('Erreur lors de l\'enregistrement du diagnostic');
      console.error(err);
    } finally {
      setUpdating(false);
    }
  };

  const getStatutActions = () => {
    if (!panne) return null;
    
    const isTechnicien = user?.roles?.some(r => r.toUpperCase() === 'TECHNICIEN');
    const isAdmin = user?.roles?.some(r => r.toUpperCase() === 'ADMIN');
    
    if (!isTechnicien && !isAdmin) return null;

    const actions = [];
    
    if (panne.statut === 'DECLAREE') {
      actions.push({ 
        label: '🔍 Diagnostiquer', 
        statut: 'DIAGNOSTIQUEE',
        color: 'bg-blue-600 hover:bg-blue-700' 
      });
    } else if (panne.statut === 'DIAGNOSTIQUEE') {
      actions.push({ 
        label: '⏳ Mettre en attente pièces', 
        statut: 'EN_ATTENTE_PIECES',
        color: 'bg-yellow-600 hover:bg-yellow-700' 
      });
      actions.push({ 
        label: '📝 Créer état des besoins', 
        action: () => navigate(`/besoins/nouveau?panne_id=${id}`),
        color: 'bg-purple-600 hover:bg-purple-700' 
      });
    } else if (panne.statut === 'EN_ATTENTE_PIECES') {
      actions.push({ 
        label: '⚙️ Démarrer intervention', 
        statut: 'EN_COURS',
        color: 'bg-orange-600 hover:bg-orange-700' 
      });
    } else if (panne.statut === 'EN_COURS') {
      actions.push({ 
        label: '✅ Clôturer la panne', 
        statut: 'TERMINEE',
        color: 'bg-green-600 hover:bg-green-700' 
      });
    }
    
    return actions;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error || !panne) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <h2 className="text-xl font-semibold text-red-700 mb-2">
            {error || 'Panne non trouvée'}
          </h2>
          <button 
            onClick={() => navigate('/pannes/mes-pannes')}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            ← Retour aux pannes
          </button>
        </div>
      </div>
    );
  }

  const statutActions = getStatutActions();
  const statutInfo = STATUT_COLORS[panne.statut] || 'bg-gray-100 text-gray-700';
  const typeIcon = TYPE_ICONS[panne.type_panne] || '📦';

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* En-tête */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/pannes/mes-pannes')}
            className="text-gray-500 hover:text-gray-700"
          >
            ←
          </button>
          <div>
            <h1 className="text-2xl font-bold">
              {typeIcon} Panne #{panne.id_panne}
            </h1>
            <p className="text-sm text-gray-500">
              Déclarée le {formatDate(panne.date_declaration)}
            </p>
          </div>
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${statutInfo}`}>
          {panne.statut}
        </span>
      </div>

      {/* Informations principales */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Bien concerné */}
        {bien && (
          <div className="bg-white rounded-lg shadow-sm border p-4">
            <h3 className="font-semibold text-gray-700 mb-3">📍 Bien concerné</h3>
            <div className="space-y-2 text-sm">
              <p className="font-medium">{bien.marque || bien.fabricant} {bien.modele}</p>
              <p className="text-gray-500">{bien.type_bien}</p>
              {bien.localisation && (
                <p className="text-gray-500">📍 {bien.localisation}</p>
              )}
              <button 
                onClick={() => navigate(`/biens/${bien.id_bien}`)}
                className="text-blue-600 hover:text-blue-800 text-xs mt-2"
              >
                Voir la fiche du bien →
              </button>
            </div>
          </div>
        )}

        {/* Détails de la panne */}
        <div className="bg-white rounded-lg shadow-sm border p-4">
          <h3 className="font-semibold text-gray-700 mb-3">🔧 Détails</h3>
          <div className="space-y-2 text-sm">
            <p><span className="text-gray-500">Type:</span> {panne.type_panne}</p>
            <p><span className="text-gray-500">Priorité:</span> {panne.priorite}</p>
            <p><span className="text-gray-500">Déclarée par:</span> Technicien #{panne.id_technicien}</p>
            {panne.date_debut && (
              <p><span className="text-gray-500">Début:</span> {formatDate(panne.date_debut)}</p>
            )}
            {panne.cout_total_reparation > 0 && (
              <p className="font-semibold text-green-600">
                💰 Coût: {panne.cout_total_reparation.toLocaleString()} FCFA
              </p>
            )}
          </div>
        </div>

        {/* Actions rapides */}
        {statutActions && statutActions.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border p-4">
            <h3 className="font-semibold text-gray-700 mb-3">⚡ Actions</h3>
            <div className="space-y-2">
              {statutActions.map((action, idx) => (
                <button
                  key={idx}
                  onClick={() => action.action ? action.action() : handleChangerStatut(action.statut)}
                  disabled={updating}
                  className={`w-full px-3 py-2 ${action.color} text-white rounded-lg text-sm disabled:opacity-50`}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Onglets */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="border-b">
          <div className="flex gap-4 px-4">
            <button
              onClick={() => setActiveTab('details')}
              className={`px-4 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'details' 
                  ? 'border-blue-600 text-blue-600' 
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              📋 Détails & Diagnostic
            </button>
            <button
              onClick={() => setActiveTab('besoins')}
              className={`px-4 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'besoins' 
                  ? 'border-blue-600 text-blue-600' 
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              📦 Besoins & Pièces ({besoins.length})
            </button>
            <button
              onClick={() => setActiveTab('historique')}
              className={`px-4 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'historique' 
                  ? 'border-blue-600 text-blue-600' 
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              🕐 Historique
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* Onglet Détails */}
          {activeTab === 'details' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-gray-700 mb-2">Description de la panne</h3>
                <p className="text-gray-600 bg-gray-50 p-4 rounded-lg">
                  {panne.description}
                </p>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <h3 className="font-semibold text-gray-700">Diagnostic</h3>
                  {!showDiagnostic && (user?.roles?.some(r => r.toUpperCase() === 'TECHNICIEN')) && (
                    <button
                      onClick={() => setShowDiagnostic(true)}
                      className="text-sm text-blue-600 hover:text-blue-800"
                    >
                      ✏️ Modifier
                    </button>
                  )}
                </div>
                
                {showDiagnostic ? (
                  <div className="space-y-3">
                    <textarea
                      value={diagnosticText}
                      onChange={(e) => setDiagnosticText(e.target.value)}
                      rows={4}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="Décrivez le diagnostic technique..."
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={handleSaveDiagnostic}
                        disabled={updating}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                      >
                        {updating ? 'Enregistrement...' : '💾 Enregistrer'}
                      </button>
                      <button
                        onClick={() => {
                          setShowDiagnostic(false);
                          setDiagnosticText(panne.diagnostic || '');
                        }}
                        className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-600 bg-gray-50 p-4 rounded-lg">
                    {panne.diagnostic || 'Aucun diagnostic enregistré'}
                  </p>
                )}
              </div>

              {panne.solution_apportee && (
                <div>
                  <h3 className="font-semibold text-gray-700 mb-2">Solution apportée</h3>
                  <p className="text-gray-600 bg-green-50 p-4 rounded-lg">
                    {panne.solution_apportee}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Onglet Besoins */}
          {activeTab === 'besoins' && (
            <div className="space-y-4">
              {besoins.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>Aucun besoin enregistré pour cette panne</p>
                  {panne.statut === 'DIAGNOSTIQUEE' && (
                    <button
                      onClick={() => navigate(`/besoins/nouveau?panne_id=${id}`)}
                      className="mt-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                    >
                      + Créer un état des besoins
                    </button>
                  )}
                </div>
              ) : (
                besoins.map((besoin) => (
                  <div key={besoin.id_besoin} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-semibold">Demande {besoin.numero_demande}</h4>
                        <p className="text-sm text-gray-500">
                          Créée le {formatDate(besoin.date_creation)}
                        </p>
                      </div>
                      <span className={`px-2 py-1 rounded text-xs ${
                        besoin.statut === 'APPROUVEE' ? 'bg-green-100 text-green-700' :
                        besoin.statut === 'REJETE' ? 'bg-red-100 text-red-700' :
                        'bg-yellow-100 text-yellow-700'
                      }`}>
                        {besoin.statut}
                      </span>
                    </div>
                    
                    {besoin.lignes && besoin.lignes.length > 0 && (
                      <div className="mt-3">
                        <h5 className="text-sm font-medium text-gray-700 mb-2">Pièces demandées:</h5>
                        <div className="space-y-1">
                          {besoin.lignes.map((ligne) => (
                            <div key={ligne.id_ligne} className="flex justify-between text-sm bg-gray-50 p-2 rounded">
                              <span>{ligne.designation_piece} x {ligne.quantite}</span>
                              <span className="font-medium">{ligne.prix_total.toLocaleString()} FCFA</span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-2 pt-2 border-t text-right font-semibold">
                          Total: {besoin.montant_total.toLocaleString()} FCFA
                        </div>
                      </div>
                    )}
                    
                    <button
                      onClick={() => navigate(`/besoins/${besoin.id_besoin}`)}
                      className="mt-3 text-sm text-blue-600 hover:text-blue-800"
                    >
                      Voir le détail →
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Onglet Historique */}
          {activeTab === 'historique' && (
            <div className="space-y-3">
              <div className="border-l-2 border-blue-600 pl-4 py-2">
                <p className="font-medium">Panne déclarée</p>
                <p className="text-sm text-gray-500">{formatDate(panne.date_declaration)}</p>
              </div>
              
              {panne.date_debut && (
                <div className="border-l-2 border-orange-600 pl-4 py-2">
                  <p className="font-medium">Intervention démarrée</p>
                  <p className="text-sm text-gray-500">{formatDate(panne.date_debut)}</p>
                </div>
              )}
              
              {panne.date_fin && (
                <div className="border-l-2 border-green-600 pl-4 py-2">
                  <p className="font-medium">Panne clôturée</p>
                  <p className="text-sm text-gray-500">{formatDate(panne.date_fin)}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FichePanne;