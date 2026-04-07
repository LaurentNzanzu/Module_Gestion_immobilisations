// frontend/src/components/biens/NouveauBien.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Paper, Typography, Stepper, Step, StepLabel, Button, TextField,
  FormControl, InputLabel, Select, MenuItem, Grid, Alert, FormHelperText
} from '@mui/material';
import { ArrowBack, Save, Cancel } from '@mui/icons-material';
import { biensService } from '../../services/biens';
import { ETAT_BIEN_OPTIONS, TYPE_BIEN_ENUM, CHAMPS_SPECIFIQUES } from '../../utils/constants';

const NouveauBien = () => {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [formData, setFormData] = useState({
    // Attributs classe mère "Bien" (UML)
    type_bien: '',
    date_acquisition: new Date().toISOString().split('T')[0],
    prix_acquisition: '',
    etat: 'neuf',
    localisation: '',
    description: '',
    image: null,
    // Attributs spécialisés (initialement vides)
    marque: '', modele: '', immatriculation: '', poids: '', dimension: '',
    type_de_carburant: '', consommation_carburant: '', consommation_huile: '', type_propulsion: '', type_vehicule: '',
    numero_serie: '', fabricant: '', puissance: '', type_alimentation: '', tension_normal: '',
    service_affecte: '', responsable: '', consommation_elec: '', frequence_maintenance: '',
    processeur: '', ram: '', stockage: '', adresse_ip: '', utilisateur_affecte: ''
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: null }));
  };

  const validateStep = (step) => {
    const newErrors = {};
    if (step === 0) {
      if (!formData.type_bien) newErrors.type_bien = 'Requis';
      if (!formData.date_acquisition) newErrors.date_acquisition = 'Requis';
      if (!formData.prix_acquisition || formData.prix_acquisition <= 0) newErrors.prix_acquisition = 'Prix valide requis';
      if (!formData.localisation) newErrors.localisation = 'Requis';
    }
    if (step === 1 && formData.type_bien) {
      if (formData.type_bien === 'vehicule') {
        if (!formData.marque) newErrors.marque = 'Requis';
        if (!formData.immatriculation) newErrors.immatriculation = 'Requis';
      } else if (formData.type_bien === 'machine') {
        if (!formData.fabricant) newErrors.fabricant = 'Requis';
        if (!formData.numero_serie) newErrors.numero_serie = 'Requis';
      } else if (formData.type_bien === 'ordinateur') {
        if (!formData.marque) newErrors.marque = 'Requis';
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => { if (validateStep(activeStep)) setActiveStep(prev => prev + 1); };
  const handleBack = () => setActiveStep(prev => prev - 1);

  const handleSubmit = async () => {
    if (!validateStep(1)) return;
    setSubmitting(true);
    try {
      const payload = {};
      // Ne garder que les champs pertinents selon le type (conformité UML)
      const commonFields = ['date_acquisition', 'prix_acquisition', 'etat', 'localisation', 'description', 'type_bien'];
      const specificFields = CHAMPS_SPECIFIQUES[formData.type_bien] || [];
      
      [...commonFields, ...specificFields].forEach(key => {
        if (formData[key] !== '' && formData[key] !== null) {
          payload[key] = formData[key];
        }
      });

      await biensService.create(payload);
      navigate('/biens');
    } catch (err) {
      setErrors({ form: err.response?.data?.detail || 'Erreur création' });
    } finally {
      setSubmitting(false);
    }
  };

  const renderSpecificFields = () => {
    const type = formData.type_bien;
    if (!type) return <Alert severity="info">Sélectionnez un type pour afficher les champs UML spécifiques.</Alert>;

    return (
      <Grid container spacing={2}>
        {CHAMPS_SPECIFIQUES[type].map(field => (
          <Grid item xs={12} md={6} key={field}>
            <TextField
              fullWidth
              label={field.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
              value={formData[field]}
              onChange={e => handleChange(field, e.target.value)}
              error={!!errors[field]}
              helperText={errors[field]}
              required={['marque', 'modele', 'immatriculation', 'fabricant', 'numero_serie'].includes(field)}
              type={['poids', 'puissance', 'consommation_carburant', 'consommation_huile', 'consommation_elec'].includes(field) ? 'number' : 'text'}
            />
          </Grid>
        ))}
      </Grid>
    );
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
        <IconButton onClick={() => navigate('/biens')}><ArrowBack /></IconButton>
        <Typography variant="h4">Ajouter un Bien (Conforme UML)</Typography>
      </Box>

      <Paper sx={{ p: 3 }}>
        <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
          {['Attributs Bien (Communs)', 'Attributs Spécialisés', 'Validation'].map(l => <Step key={l}><StepLabel>{l}</StepLabel></Step>)}
        </Stepper>

        {errors.form && <Alert severity="error" sx={{ mb: 2 }}>{errors.form}</Alert>}

        {activeStep === 0 && (
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth error={!!errors.type_bien}>
                <InputLabel>Type de Bien *</InputLabel>
                <Select value={formData.type_bien} label="Type de Bien *" onChange={e => handleChange('type_bien', e.target.value)}>
                  {TYPE_BIEN_ENUM.map(t => <MenuItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</MenuItem>)}
                </Select>
                {errors.type_bien && <FormHelperText>{errors.type_bien}</FormHelperText>}
              </FormControl>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Date d'acquisition *" type="date" value={formData.date_acquisition} onChange={e => handleChange('date_acquisition', e.target.value)} InputLabelProps={{ shrink: true }} error={!!errors.date_acquisition} helperText={errors.date_acquisition} required />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Prix d'acquisition *" type="number" value={formData.prix_acquisition} onChange={e => handleChange('prix_acquisition', e.target.value)} error={!!errors.prix_acquisition} helperText={errors.prix_acquisition} required />
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>État</InputLabel>
                <Select value={formData.etat} label="État" onChange={e => handleChange('etat', e.target.value)}>
                  {ETAT_BIEN_OPTIONS.map(o => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Localisation *" value={formData.localisation} onChange={e => handleChange('localisation', e.target.value)} error={!!errors.localisation} helperText={errors.localisation} required />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Description" multiline rows={3} value={formData.description} onChange={e => handleChange('description', e.target.value)} />
            </Grid>
          </Grid>
        )}

        {activeStep === 1 && renderSpecificFields()}

        {activeStep === 2 && (
          <Box>
            <Typography variant="h6" gutterBottom>Récapitulatif UML</Typography>
            <Paper variant="outlined" sx={{ p: 2, bgcolor: 'grey.50' }}>
              <Grid container spacing={1}>
                <Grid item xs={4}><Typography variant="body2" color="text.secondary">Type:</Typography></Grid>
                <Grid item xs={8}><Typography>{formData.type_bien}</Typography></Grid>
                <Grid item xs={4}><Typography variant="body2" color="text.secondary">Prix:</Typography></Grid>
                <Grid item xs={8}><Typography>{formData.prix_acquisition} $</Typography></Grid>
                <Grid item xs={4}><Typography variant="body2" color="text.secondary">État:</Typography></Grid>
                <Grid item xs={8}><Typography>{formData.etat}</Typography></Grid>
                <Grid item xs={4}><Typography variant="body2" color="text.secondary">Localisation:</Typography></Grid>
                <Grid item xs={8}><Typography>{formData.localisation}</Typography></Grid>
              </Grid>
            </Paper>
          </Box>
        )}

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
          <Button disabled={activeStep === 0} onClick={handleBack}>Retour</Button>
          <Box>
            {activeStep === 2 ? (
              <Button variant="contained" onClick={handleSubmit} disabled={submitting} startIcon={<Save />}>
                {submitting ? 'Création...' : 'Enregistrer le Bien'}
              </Button>
            ) : (
              <Button variant="contained" onClick={handleNext}>Suivant</Button>
            )}
            <Button sx={{ ml: 1 }} onClick={() => navigate('/biens')} startIcon={<Cancel />}>Annuler</Button>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
};

export default NouveauBien;