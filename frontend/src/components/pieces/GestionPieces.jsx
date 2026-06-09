// frontend/src/components/pannes/GestionPieces.jsx
import React, { useState, useEffect } from 'react';
import {
  Box, Paper, Typography, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Button, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Chip, Alert, CircularProgress, InputAdornment,
  FormControl, InputLabel, Select, MenuItem, Grid, Tooltip
} from '@mui/material';
import {
  Add, Edit, Delete, Search, Warning, CheckCircle,
  LocalShipping, AttachMoney, Inventory, FilterList
} from '@mui/icons-material';
import { piecesService } from '../../services/pieces';
import { useAuth } from '../../hooks/useAuth';
import ConfirmDialog from '../common/ConfirmDialog';

const GestionPieces = () => {
  const { hasPermission } = useAuth();
  const canEdit = hasPermission('edit_piece') || hasPermission('create_piece');

  const [pieces, setPieces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStock, setFilterStock] = useState('all');
  const [filterCompatible, setFilterCompatible] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingPiece, setEditingPiece] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, id: null });
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [formData, setFormData] = useState({
    numero_serie: '',
    designation: '',
    prix_achat: '',
    prix_vente: '',
    stock_actuel: 0,
    stock_minimum: 5,
    compatible_avec: 'VEHICULE',
    fournisseur: ''
  });

 const compatibleOptions = [
  { value: 'VEHICULE', label: 'Véhicule', icon: '🚗' },  
  { value: 'ORDINATEUR', label: 'Ordinateur', icon: '💻' },  
  { value: 'MACHINE_PRODUCTION', label: 'Machine de production', icon: '🏭' }  
];

  useEffect(() => {
    fetchPieces();
  }, [filterStock, filterCompatible]);

  const fetchPieces = async () => {
    try {
      setLoading(true);
      const params = { est_active: true };
      if (filterStock === 'low') params.stock_alert = true;
      const data = await piecesService.getAll(params);
      setPieces(data);
    } catch (err) {
      console.error('Erreur chargement pièces:', err);
      setError('Impossible de charger le catalogue');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation du numéro de série UNIQUEMENT s'il est renseigné
    if (formData.numero_serie && !/^\d+$/.test(formData.numero_serie)) {
      setError('Le numéro de série doit contenir uniquement des chiffres');
      return;
    }
    
    try {
      const payload = {
        ...formData,
        prix_achat: parseFloat(formData.prix_achat),
        prix_vente: formData.prix_vente ? parseFloat(formData.prix_vente) : null,
        stock_actuel: parseInt(formData.stock_actuel),
        stock_minimum: parseInt(formData.stock_minimum),
      };

      // Pour l'édition, ne pas envoyer numero_serie s'il est vide
      if (!editingPiece && !payload.numero_serie) {
        delete payload.numero_serie; // Le backend le générera automatiquement
      }

      if (editingPiece) {
        await piecesService.update(editingPiece.id_piece, payload);
        setSuccess('Pièce modifiée avec succès');
      } else {
        await piecesService.create(payload);
        setSuccess('Pièce ajoutée avec succès');
      }
      setShowForm(false);
      setEditingPiece(null);
      resetForm();
      fetchPieces();
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de l\'enregistrement');
    }
  };
  const handleDelete = async (id) => {
    try {
      await piecesService.delete(id);
      setSuccess('Pièce supprimée');
      fetchPieces();
    } catch (err) {
      setError('Erreur lors de la suppression');
    }
  };

  const resetForm = () => {
    setFormData({
      numero_serie: '',
      designation: '',
      prix_achat: '',
      prix_vente: '',
      stock_actuel: 0,
      stock_minimum: 5,
      compatible_avec: 'VEHICULE',
      fournisseur: ''
    });
  };

  const openEdit = (piece) => {
    setEditingPiece(piece);
    setFormData({
      numero_serie: piece.numero_serie,
      designation: piece.designation,
      prix_achat: piece.prix_achat.toString(),
      prix_vente: piece.prix_vente?.toString() || '',
      stock_actuel: piece.stock_actuel,
      stock_minimum: piece.stock_minimum,
      compatible_avec: piece.compatible_avec,
      fournisseur: piece.fournisseur || ''
    });
    setShowForm(true);
  };

  const getCompatibleLabel = (value) => {
    const option = compatibleOptions.find(opt => opt.value === value);
    return option ? `${option.icon} ${option.label}` : value;
  };

  // Filtrage
  const filteredPieces = pieces.filter(piece => {
    const matchesSearch = searchTerm === '' || 
      piece.numero_serie.toLowerCase().includes(searchTerm.toLowerCase()) ||
      piece.designation.toLowerCase().includes(searchTerm.toLowerCase());
    
    const isLowStock = piece.stock_actuel < piece.stock_minimum;
    const matchesStock = filterStock === 'all' || 
      (filterStock === 'low' && isLowStock) ||
      (filterStock === 'ok' && !isLowStock);
    
    const matchesCompatible = filterCompatible === 'all' || piece.compatible_avec === filterCompatible;
    
    return matchesSearch && matchesStock && matchesCompatible;
  });

  // Statistiques
  const stats = {
    total: pieces.length,
    lowStock: pieces.filter(p => p.stock_actuel < p.stock_minimum).length,
    totalValue: pieces.reduce((sum, p) => sum + (p.prix_achat * p.stock_actuel), 0),
    byCompatible: {
      VEHICULE: pieces.filter(p => p.compatible_avec === 'VEHICULE').length,
      ORDINATEUR: pieces.filter(p => p.compatible_avec === 'ORDINATEUR').length,
      MACHINE_PRODUCTION: pieces.filter(p => p.compatible_avec === 'MACHINE_PRODUCTION').length
    }
  };

  if (loading && pieces.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4">🔧 Gestion des pièces de rechange</Typography>
          <Typography variant="body2" color="text.secondary">
            Catalogue et suivi des stocks
          </Typography>
        </Box>
        {canEdit && (
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => { resetForm(); setEditingPiece(null); setShowForm(true); }}
          >
            Nouvelle pièce
          </Button>
        )}
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      {/* Statistiques */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Inventory color="primary" />
            <Box>
              <Typography variant="body2" color="text.secondary">Total pièces</Typography>
              <Typography variant="h6">{stats.total}</Typography>
            </Box>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Warning color={stats.lowStock > 0 ? "error" : "success"} />
            <Box>
              <Typography variant="body2" color="text.secondary">Alertes stock</Typography>
              <Typography variant="h6" color={stats.lowStock > 0 ? "error" : "success"}>
                {stats.lowStock}
              </Typography>
            </Box>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
            <AttachMoney color="success" />
            <Box>
              <Typography variant="body2" color="text.secondary">Valeur stock</Typography>
              <Typography variant="h6">{stats.totalValue.toLocaleString()} FCFA</Typography>
            </Box>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>Répartition</Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Chip size="small" label={`🚗 ${stats.byCompatible.VEHICULE}`} />
              <Chip size="small" label={`💻 ${stats.byCompatible.ORDINATEUR}`} />
              <Chip size="small" label={`🏭 ${stats.byCompatible.MACHINE_PRODUCTION}`} />
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Filtres */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              placeholder="Rechercher par numéro série ou désignation..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                )
              }}
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel>Filtrer par stock</InputLabel>
              <Select
                value={filterStock}
                label="Filtrer par stock"
                onChange={(e) => setFilterStock(e.target.value)}
              >
                <MenuItem value="all">Toutes les pièces</MenuItem>
                <MenuItem value="low">⚠️ Stock faible</MenuItem>
                <MenuItem value="ok">✅ Stock suffisant</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel>Filtrer par compatibilité</InputLabel>
              <Select
                value={filterCompatible}
                label="Filtrer par compatibilité"
                onChange={(e) => setFilterCompatible(e.target.value)}
              >
                <MenuItem value="all">Tous</MenuItem>
                <MenuItem value="VEHICULE">🚗 Véhicule</MenuItem>
                <MenuItem value="ORDINATEUR">💻 Ordinateur</MenuItem>
                <MenuItem value="MACHINE_PRODUCTION">🏭 Machine production</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={2}>
            <Button
              fullWidth
              variant="outlined"
              onClick={() => { setSearchTerm(''); setFilterStock('all'); setFilterCompatible('all'); }}
            >
              Réinitialiser
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Tableau */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: 'primary.main' }}>
              <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>N° Série</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Désignation</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Compatibilité</TableCell>
              <TableCell align="right" sx={{ color: 'white', fontWeight: 'bold' }}>Prix (FCFA)</TableCell>
              <TableCell align="center" sx={{ color: 'white', fontWeight: 'bold' }}>Stock</TableCell>
              <TableCell align="center" sx={{ color: 'white', fontWeight: 'bold' }}>Statut</TableCell>
              <TableCell align="center" sx={{ color: 'white', fontWeight: 'bold' }}>Fournisseur</TableCell>
              {canEdit && <TableCell align="center" sx={{ color: 'white', fontWeight: 'bold' }}>Actions</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredPieces.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canEdit ? 8 : 7} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">
                    {searchTerm || filterStock !== 'all' || filterCompatible !== 'all'
                      ? 'Aucune pièce ne correspond aux critères'
                      : 'Aucune pièce enregistrée'}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              filteredPieces.map((piece) => {
                const isLowStock = piece.stock_actuel < piece.stock_minimum;
                return (
                  <TableRow key={piece.id_piece} hover>
                    <TableCell>
                      <Typography variant="body2" fontFamily="monospace" fontWeight={500}>
                        {piece.numero_serie}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>{piece.designation}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={getCompatibleLabel(piece.compatible_avec)}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={500}>
                        {piece.prix_achat.toLocaleString()}
                      </Typography>
                      {piece.prix_vente && (
                        <Typography variant="caption" color="text.secondary">
                          Vente: {piece.prix_vente.toLocaleString()}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <Typography variant="body2" fontWeight={500}>
                          {piece.stock_actuel} / {piece.stock_minimum}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          min: {piece.stock_minimum}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell align="center">
                      {isLowStock ? (
                        <Chip
                          icon={<Warning fontSize="small" />}
                          label="Stock faible"
                          size="small"
                          color="error"
                          variant="outlined"
                        />
                      ) : (
                        <Chip
                          icon={<CheckCircle fontSize="small" />}
                          label="OK"
                          size="small"
                          color="success"
                          variant="outlined"
                        />
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Typography variant="body2">{piece.fournisseur || '—'}</Typography>
                    </TableCell>
                    {canEdit && (
                      <TableCell align="center">
                        <Tooltip title="Modifier">
                          <IconButton size="small" color="primary" onClick={() => openEdit(piece)}>
                            <Edit />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Supprimer">
                          <IconButton size="small" color="error" onClick={() => setDeleteConfirm({ open: true, id: piece.id_piece })}>
                            <Delete />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Formulaire Modal */}
      <Dialog open={showForm} onClose={() => { setShowForm(false); setEditingPiece(null); resetForm(); }} maxWidth="md" fullWidth>
        <DialogTitle>
          {editingPiece ? 'Modifier la pièce' : 'Nouvelle pièce de rechange'}
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Numéro de série (optionnel)"
                  value={formData.numero_serie}
                  onChange={(e) => setFormData({ ...formData, numero_serie: e.target.value })}
                  helperText="Laissez vide pour génération automatique"
                  error={formData.numero_serie && !/^[A-Za-z0-9]+$/.test(formData.numero_serie)}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Désignation *"
                  value={formData.designation}
                  onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                  required
                />
              </Grid>
              <Grid item xs={12}>
                <FormControl fullWidth required>
                  <InputLabel>Compatible avec *</InputLabel>
                  <Select
                    value={formData.compatible_avec}
                    label="Compatible avec *"
                    onChange={(e) => setFormData({ ...formData, compatible_avec: e.target.value })}
                  >
                    {compatibleOptions.map(opt => (
                      <MenuItem key={opt.value} value={opt.value}>
                        {opt.icon} {opt.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Prix d'achat (FCFA) *"
                  type="number"
                  value={formData.prix_achat}
                  onChange={(e) => setFormData({ ...formData, prix_achat: e.target.value })}
                  required
                  inputProps={{ min: 0, step: 1 }}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Prix de vente (FCFA)"
                  type="number"
                  value={formData.prix_vente}
                  onChange={(e) => setFormData({ ...formData, prix_vente: e.target.value })}
                  inputProps={{ min: 0, step: 1 }}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Fournisseur"
                  value={formData.fournisseur}
                  onChange={(e) => setFormData({ ...formData, fournisseur: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Stock actuel *"
                  type="number"
                  value={formData.stock_actuel}
                  onChange={(e) => setFormData({ ...formData, stock_actuel: e.target.value })}
                  required
                  inputProps={{ min: 0 }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Stock minimum (alerte) *"
                  type="number"
                  value={formData.stock_minimum}
                  onChange={(e) => setFormData({ ...formData, stock_minimum: e.target.value })}
                  required
                  helperText="Seuil d'alerte pour commande automatique"
                  inputProps={{ min: 1 }}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 3 }}>
            <Button onClick={() => { setShowForm(false); setEditingPiece(null); resetForm(); }} color="inherit">
              Annuler
            </Button>
            <Button type="submit" variant="contained">
              {editingPiece ? 'Mettre à jour' : 'Ajouter la pièce'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <ConfirmDialog
        open={deleteConfirm.open}
        title="Supprimer la pièce"
        content="Êtes-vous sûr de vouloir supprimer cette pièce ? Cette action est irréversible."
        onConfirm={() => { handleDelete(deleteConfirm.id); setDeleteConfirm({ open: false, id: null }); }}
        onCancel={() => setDeleteConfirm({ open: false, id: null })}
      />
    </Box>
  );
};

export default GestionPieces;