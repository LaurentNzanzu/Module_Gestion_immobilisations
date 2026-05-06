// frontend/src/components/biens/ListeBiens.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { biensService } from '../../services/biens';
import { useAuth } from '../../hooks/useAuth';
import { 
  PlusIcon, 
  MagnifyingGlassIcon,
  ArrowPathIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  QrCodeIcon,
  ChevronLeftIcon,
  ChevronRightIcon
} from '@heroicons/react/24/outline';
import Card from '../ui/Card';
import Button from '../ui/Button';
import LoadingSpinner from '../ui/LoadingSpinner';
import ConfirmDialog from '../common/ConfirmDialog';
import QRCodeGenerator from '../common/QRCodeGenerator';

const ListeBiens = () => {
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  
  // États
  const [biens, setBiens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [qrDialogOpen, setQrDialogOpen] = useState(false);
  const [selectedBien, setSelectedBien] = useState(null);
  
  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({
    search: '',
    type_bien: '',
    etat: ''
  });
  
  // Modal suppression
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null, nom: '' });

  // Configuration des états
  const getEtatConfig = (etat) => {
    const config = {
      'NEUF': { label: 'Neuf', color: 'bg-green-100 text-green-700' },
      'BON': { label: 'Bon état', color: 'bg-blue-100 text-blue-700' },
      'USAGE': { label: 'En usage', color: 'bg-yellow-100 text-yellow-700' },
      'PANNE': { label: 'En panne', color: 'bg-red-100 text-red-700' },
      'REFORME': { label: 'Réformé', color: 'bg-gray-100 text-gray-700' },
      'MAINTENANCE': { label: 'En maintenance', color: 'bg-orange-100 text-orange-700' },
    };
    return config[etat] || { label: etat || 'Inconnu', color: 'bg-gray-100 text-gray-700' };
  };

  const getTypeConfig = (type) => {
    const config = {
      'vehicule': { label: 'Véhicule', color: 'bg-emerald-100 text-emerald-700' },
      'machine': { label: 'Machine', color: 'bg-purple-100 text-purple-700' },
      'ordinateur': { label: 'Ordinateur', color: 'bg-cyan-100 text-cyan-700' },
    };
    return config[type] || { label: type || 'Autre', color: 'bg-gray-100 text-gray-700' };
  };

  // Chargement des biens
  const fetchBiens = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params = {
        page: page + 1,
        limit: rowsPerPage,
        type_bien: filters.type_bien || undefined,
        etat: filters.etat || undefined,
        search: filters.search || undefined
      };
      
      const response = await biensService.getAll(params);
      setBiens(response?.biens || []);
      setTotal(response?.total || 0);
    } catch (err) {
      console.error('Erreur fetchBiens:', err);
      setError(err.response?.data?.detail || 'Erreur lors du chargement des biens');
      setBiens([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, rowsPerPage, filters.type_bien, filters.etat, filters.search]);

  useEffect(() => {
    fetchBiens();
  }, [fetchBiens]);

  // Handlers
  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
    setPage(0);
  };

  const handleView = (id) => navigate(`/biens/${id}`);
  const handleEdit = (id) => navigate(`/biens/${id}/edit`);
  
  const handleDelete = async (id) => {
    try {
      await biensService.delete(id);
      fetchBiens();
    } catch (err) {
      setError('Erreur lors de la suppression');
    }
  };

  const handleViewQR = (bien) => {
    setSelectedBien(bien);
    setQrDialogOpen(true);
  };

  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('fr-FR');
  };

  const formatPrice = (price) => {
    if (!price) return '-';
    return new Intl.NumberFormat('fr-FR').format(price) + ' FCFA';
  };

  const totalPages = Math.ceil(total / rowsPerPage);

  if (loading) {
    return <LoadingSpinner message="Chargement des biens..." />;
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">📦 Gestion des Biens</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gérez l'inventaire de vos véhicules, machines et équipements
          </p>
        </div>
        {hasPermission && hasPermission('create_bien') !== false && (
          <Button onClick={() => navigate('/biens/nouveau')} className="flex items-center gap-2">
            <PlusIcon className="w-4 h-4" />
            Nouveau bien
          </Button>
        )}
      </div>

      {/* Filtres */}
      <Card>
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-500 mb-1">Recherche</label>
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Marque, modèle, numéro de série..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>
          <div className="w-full md:w-48">
            <label className="block text-xs font-medium text-gray-500 mb-1">Type</label>
            <select
              value={filters.type_bien}
              onChange={(e) => handleFilterChange('type_bien', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Tous</option>
              <option value="vehicule">Véhicule</option>
              <option value="machine">Machine</option>
              <option value="ordinateur">Ordinateur</option>
            </select>
          </div>
          <div className="w-full md:w-48">
            <label className="block text-xs font-medium text-gray-500 mb-1">État</label>
            <select
              value={filters.etat}
              onChange={(e) => handleFilterChange('etat', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Tous</option>
              <option value="NEUF">Neuf</option>
              <option value="BON">Bon état</option>
              <option value="USAGE">En usage</option>
              <option value="PANNE">En panne</option>
              <option value="REFORME">Réformé</option>
              <option value="MAINTENANCE">En maintenance</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={fetchBiens}
              className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
              title="Actualiser"
            >
              <ArrowPathIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </Card>

      {/* Erreur */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Tableau */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Marque / Modèle</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Acquisition</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Prix</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">État</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Localisation</th>
                <th className="text-center px-6 py-3 text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {biens.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-gray-400">
                    Aucun bien trouvé
                  </td>
                </tr>
              ) : (
                biens.map((bien) => {
                  const typeConfig = getTypeConfig(bien.type_bien);
                  const etatConfig = getEtatConfig(bien.etat);
                  return (
                    <tr key={bien.id_bien || bien.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${typeConfig.color}`}>
                          {typeConfig.label}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">
                          {bien.marque || bien.fabricant || 'N/A'} {bien.modele || ''}
                        </div>
                        {(bien.immatriculation || bien.numero_serie) && (
                          <div className="text-xs text-gray-400 mt-0.5">
                            {bien.immatriculation || `SN: ${bien.numero_serie}`}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {formatDate(bien.date_acquisition)}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        {formatPrice(bien.prix_acquisition)}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${etatConfig.color}`}>
                          {etatConfig.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {bien.localisation || '-'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleView(bien.id_bien || bien.id)}
                            className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Voir"
                          >
                            <EyeIcon className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(bien.id_bien || bien.id)}
                            className="p-1.5 text-amber-500 hover:bg-amber-50 rounded-lg transition-colors"
                            title="Modifier"
                          >
                            <PencilIcon className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleViewQR(bien)}
                            className="p-1.5 text-purple-500 hover:bg-purple-50 rounded-lg transition-colors"
                            title="QR Code"
                          >
                            <QrCodeIcon className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setConfirmDelete({ 
                              open: true, 
                              id: bien.id_bien || bien.id,
                              nom: bien.marque || bien.fabricant || bien.nom || 'ce bien'
                            })}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Supprimer"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 0 && (
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 px-6 py-4 border-t border-gray-100 bg-gray-50">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">Lignes par page :</span>
              <select
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(parseInt(e.target.value));
                  setPage(0);
                }}
                className="px-2 py-1 border border-gray-300 rounded-lg text-sm"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 0}
                className="p-2 text-gray-500 hover:text-primary-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeftIcon className="w-5 h-5" />
              </button>
              <span className="text-sm text-gray-600">
                Page {page + 1} sur {totalPages}
              </span>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page + 1 >= totalPages}
                className="p-2 text-gray-500 hover:text-primary-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRightIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </Card>

      {/* Modal QR Code */}
      {selectedBien && (
        <QRCodeGenerator
          bienId={selectedBien.id_bien}
          qrCode={selectedBien.qr_code}
          open={qrDialogOpen}
          onClose={() => {
            setQrDialogOpen(false);
            setSelectedBien(null);
          }}
        />
      )}

      {/* Modal confirmation suppression */}
      <ConfirmDialog
        open={confirmDelete.open}
        title="Supprimer ce bien ?"
        content={`Êtes-vous sûr de vouloir supprimer "${confirmDelete.nom}" ? Cette action est irréversible.`}
        onConfirm={() => {
          if (confirmDelete.id) handleDelete(confirmDelete.id);
          setConfirmDelete({ open: false, id: null, nom: '' });
        }}
        onCancel={() => setConfirmDelete({ open: false, id: null, nom: '' })}
        type="danger"
      />
    </div>
  );
};

export default ListeBiens;