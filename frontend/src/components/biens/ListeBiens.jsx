// frontend/src/components/biens/ListeBiens.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, TablePagination,
  IconButton, Chip, TextField, InputAdornment, Button,
  FormControl, InputLabel, Select, MenuItem, Tooltip
} from '@mui/material';
import { 
  Add, Search, Edit, Delete, Visibility, QrCode, 
  FilterList, Refresh
} from '@mui/icons-material';
import { biensService } from '../../services/biens';
import { useAuth } from '../../hooks/useAuth';
import LoadingSpinner from '../common/LoadingSpinner';
import ConfirmDialog from '../common/ConfirmDialog';
import { formatDate, formatPrice } from '../../utils/formatters';
import { ETAT_BIEN_COLORS, TYPE_BIEN_LABELS } from '../../utils/constants';

const ListeBiens = () => {
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  
  // État des données
  const [biens, setBiens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // État de pagination et filtres
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({
    search: '',
    type_bien: '',
    etat: ''
  });
  
  // État modals
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });

  // Chargement des biens
  const fetchBiens = useCallback(async () => {
    try {
      setLoading(true);
      const response = await biensService.getAll({
        page: page + 1,
        limit: rowsPerPage,
        ...filters
      });
      setBiens(response.biens || []);
      setTotal(response.total || 0);
      setError(null);
    } catch (err) {
      setError('Erreur lors du chargement des biens');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, rowsPerPage, filters]);

  useEffect(() => {
    fetchBiens();
  }, [fetchBiens]);

  // Gestionnaires d'événements
  const handlePageChange = (_, newPage) => setPage(newPage);
  
  const handleRowsPerPageChange = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
    setPage(0);
  };

  const handleSearch = (value) => {
    handleFilterChange('search', value);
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

  const handleGenerateQR = async (id) => {
    try {
      const blob = await biensService.generateQRCode(id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `qr-code-bien-${id}.png`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Erreur lors de la génération du QR code');
    }
  };

  const getEtatLabel = (etat) => {
    const labels = {
      neuf: 'Neuf',
      bon: 'Bon état',
      usage: 'En usage',
      panne: 'En panne',
      reforme: 'Réformé',
      maintenance: 'En maintenance'
    };
    return labels[etat] || etat;
  };

  if (loading) return <LoadingSpinner fullScreen />;
  if (error) return <Typography color="error">{error}</Typography>;

  return (
    <Box sx={{ p: 3 }}>
      {/* En-tête */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Gestion des Biens</Typography>
        {hasPermission('create_bien') && (
          <Button
            variant="contained"
            color="primary"
            startIcon={<Add />}
            onClick={() => navigate('/biens/nouveau')}
          >
            Nouveau Bien
          </Button>
        )}
      </Box>

      {/* Filtres */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <TextField
            placeholder="Rechercher..."
            value={filters.search}
            onChange={(e) => handleSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              )
            }}
            size="small"
            sx={{ minWidth: 250 }}
          />
          
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Type</InputLabel>
            <Select
              value={filters.type_bien}
              label="Type"
              onChange={(e) => handleFilterChange('type_bien', e.target.value)}
            >
              <MenuItem value="">Tous</MenuItem>
              <MenuItem value="vehicule">Véhicule</MenuItem>
              <MenuItem value="machine">Machine</MenuItem>
              <MenuItem value="ordinateur">Ordinateur</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>État</InputLabel>
            <Select
              value={filters.etat}
              label="État"
              onChange={(e) => handleFilterChange('etat', e.target.value)}
            >
              <MenuItem value="">Tous</MenuItem>
              {Object.keys(ETAT_BIEN_COLORS).map(etat => (
                <MenuItem key={etat} value={etat}>{getEtatLabel(etat)}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <IconButton onClick={fetchBiens} title="Actualiser">
            <Refresh />
          </IconButton>
        </Box>
      </Paper>

      {/* Tableau des biens */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>QR Code</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Marque/Modèle</TableCell>
              <TableCell>Acquisition</TableCell>
              <TableCell>Prix</TableCell>
              <TableCell>État</TableCell>
              <TableCell>Localisation</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {biens.map((bien) => (
              <TableRow key={bien.id_bien} hover>
                <TableCell>
                  <Tooltip title={bien.qr_code}>
                    <Chip 
                      label={bien.qr_code?.slice(-8)} 
                      size="small" 
                      variant="outlined"
                    />
                  </Tooltip>
                </TableCell>
                <TableCell>
                  <Chip 
                    label={TYPE_BIEN_LABELS[bien.type_bien] || bien.type_bien}
                    size="small"
                    color="info"
                    variant="outlined"
                  />
                </TableCell>
                <TableCell>
                  <Typography variant="body2" fontWeight={500}>
                    {bien.marque || bien.fabricant} {bien.modele}
                  </Typography>
                  {bien.immatriculation && (
                    <Typography variant="caption" color="text.secondary">
                      {bien.immatriculation}
                    </Typography>
                  )}
                  {bien.numero_serie && (
                    <Typography variant="caption" color="text.secondary">
                      S/N: {bien.numero_serie}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>{formatDate(bien.date_acquisition)}</TableCell>
                <TableCell>{formatPrice(bien.prix_acquisition)}</TableCell>
                <TableCell>
                  <Chip
                    label={getEtatLabel(bien.etat)}
                    size="small"
                    sx={{
                      bgcolor: ETAT_BIEN_COLORS[bien.etat] + '20',
                      color: ETAT_BIEN_COLORS[bien.etat],
                      '& .MuiChip-label': { fontWeight: 500 }
                    }}
                  />
                </TableCell>
                <TableCell>{bien.localisation || '-'}</TableCell>
                <TableCell align="right">
                  <Tooltip title="Voir">
                    <IconButton size="small" onClick={() => handleView(bien.id_bien)}>
                      <Visibility fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  {hasPermission('edit_bien') && (
                    <Tooltip title="Modifier">
                      <IconButton size="small" onClick={() => handleEdit(bien.id_bien)}>
                        <Edit fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  <Tooltip title="QR Code">
                    <IconButton size="small" onClick={() => handleGenerateQR(bien.id_bien)}>
                      <QrCode fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  {hasPermission('delete_bien') && (
                    <Tooltip title="Supprimer">
                      <IconButton 
                        size="small" 
                        color="error"
                        onClick={() => setConfirmDelete({ open: true, id: bien.id_bien })}
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {biens.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">
                    Aucun bien trouvé{filters.search || filters.type_bien || filters.etat ? ' avec ces filtres' : ''}
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Pagination */}
      <TablePagination
        component="div"
        count={total}
        page={page}
        onPageChange={handlePageChange}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={handleRowsPerPageChange}
        rowsPerPageOptions={[5, 10, 25, 50]}
        labelRowsPerPage="Biens par page"
      />

      {/* Dialog de confirmation */}
      <ConfirmDialog
        open={confirmDelete.open}
        title="Supprimer ce bien ?"
        content="Cette action est irréversible. Le bien et toutes ses données associées seront supprimés."
        onConfirm={() => {
          if (confirmDelete.id) handleDelete(confirmDelete.id);
          setConfirmDelete({ open: false, id: null });
        }}
        onCancel={() => setConfirmDelete({ open: false, id: null })}
      />
    </Box>
  );
};

export default ListeBiens;