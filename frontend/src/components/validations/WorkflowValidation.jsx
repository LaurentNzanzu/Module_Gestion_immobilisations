// frontend/src/components/validations/WorkflowValidation.jsx
import React from 'react';
import {
  Box, Stepper, Step, StepLabel, StepIcon,
  Paper, Typography, Chip, Divider, List, ListItem,
  ListItemIcon, ListItemText, Avatar
} from '@mui/material';
import {
  CheckCircle, HourglassEmpty, Cancel, Person,
  Comment, CalendarToday
} from '@mui/icons-material';
import { formatDate } from '../../utils/formatters';

const WorkflowValidation = ({ workflow }) => {
  if (!workflow) return null;

  const STEPS = [
    { ordre: 'DG', label: 'Direction Générale', icon: '👔' },
    { ordre: 'COMPTABLE', label: 'Service Comptable', icon: '💰' },
    { ordre: 'CAISSE', label: 'Service Caisse', icon: '💵' }
  ];

  const getStepIcon = (etape) => {
    const validation = workflow.validations_realisees?.find(
      v => v.ordre === etape.ordre
    );

    if (!validation) {
      // Étape non encore atteinte
      return <HourglassEmpty sx={{ color: 'text.secondary' }} />;
    }

    if (validation.decision === 'APPROUVE') {
      return <CheckCircle sx={{ color: 'success.main' }} />;
    }
    if (validation.decision === 'REJETE') {
      return <Cancel sx={{ color: 'error.main' }} />;
    }
    return <HourglassEmpty sx={{ color: 'warning.main' }} />;
  };

  const getStepStatus = (etape, index) => {
    const validation = workflow.validations_realisees?.find(
      v => v.ordre === etape.ordre
    );

    if (!validation) {
      // Étape future
      return {
        status: 'pending',
        color: 'text.secondary',
        label: 'En attente'
      };
    }

    if (validation.decision === 'APPROUVE') {
      return {
        status: 'approved',
        color: 'success.main',
        label: 'Approuvé'
      };
    }
    if (validation.decision === 'REJETE') {
      return {
        status: 'rejected',
        color: 'error.main',
        label: 'Rejeté'
      };
    }
    return {
      status: 'pending',
      color: 'warning.main',
      label: 'En cours'
    };
  };

  const getCurrentStep = () => {
    const currentStatut = workflow.statut_actuel;
    
    if (currentStatut === 'BROUILLON' || currentStatut === 'EN_VALIDATION') return 0;
    if (currentStatut === 'DG_VALIDE') return 1;
    if (currentStatut === 'COMPTABLE_VALIDE') return 2;
    if (currentStatut === 'CAISSE_VALIDE' || currentStatut === 'APPROUVEE') return 3;
    if (currentStatut === 'REJETE') return -1;
    
    return 0;
  };

  const activeStep = getCurrentStep();

  return (
    <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
      <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        🔄 Workflow de validation
      </Typography>
      
      <Divider sx={{ mb: 3 }} />

      {/* Stepper principal */}
      <Stepper 
        activeStep={activeStep >= 0 ? activeStep : 0} 
        alternativeLabel
        sx={{ mb: 4 }}
      >
        {STEPS.map((etape, index) => {
          const stepInfo = getStepStatus(etape, index);
          const validation = workflow.validations_realisees?.find(
            v => v.ordre === etape.ordre
          );

          return (
            <Step 
              key={etape.ordre}
              completed={stepInfo.status === 'approved'}
              error={stepInfo.status === 'rejected'}
            >
              <StepLabel
                StepIconComponent={(props) => (
                  <StepIcon
                    {...props}
                    icon={getStepIcon(etape)}
                    sx={{
                      '&.Mui-completed': { color: 'success.main' },
                      '&.Mui-error': { color: 'error.main' }
                    }}
                  />
                )}
                sx={{
                  '& .MuiStepLabel-label': {
                    color: stepInfo.color,
                    fontWeight: stepInfo.status === 'approved' ? 600 : 400
                  }
                }}
              >
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" fontWeight={500}>
                    {etape.icon} {etape.label}
                  </Typography>
                  <Typography variant="caption" color={stepInfo.color}>
                    {stepInfo.label}
                  </Typography>
                  {validation && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                      {validation.validateur}
                    </Typography>
                  )}
                </Box>
              </StepLabel>
            </Step>
          );
        })}
      </Stepper>

      {/* Détails des validations réalisées */}
      {workflow.validations_realisees?.length > 0 && (
        <Box>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            📋 Historique des validations
          </Typography>
          <List dense>
            {workflow.validations_realisees.map((validation, idx) => (
              <ListItem 
                key={idx}
                sx={{ 
                  bgcolor: validation.decision === 'REJETE' ? 'error.50' : 'success.50',
                  borderRadius: 1,
                  mb: 1
                }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>
                  {validation.decision === 'APPROUVE' ? (
                    <CheckCircle color="success" fontSize="small" />
                  ) : (
                    <Cancel color="error" fontSize="small" />
                  )}
                </ListItemIcon>
                <ListItemText
                  primary={
                    <Typography variant="body2" fontWeight={500}>
                      {validation.ordre} — {validation.decision === 'APPROUVE' ? '✅ Approuvé' : '❌ Rejeté'}
                    </Typography>
                  }
                  secondary={
                    <Box sx={{ mt: 0.5 }}>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Person fontSize="inherit" /> {validation.validateur}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <CalendarToday fontSize="inherit" /> {formatDate(validation.date)}
                      </Typography>
                      {validation.commentaire && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5, mt: 0.5 }}>
                          <Comment fontSize="inherit" /> "{validation.commentaire}"
                        </Typography>
                      )}
                    </Box>
                  }
                />
              </ListItem>
            ))}
          </List>
        </Box>
      )}

      {/* État actuel */}
      <Box sx={{ mt: 3, p: 2, bgcolor: 'primary.50', borderRadius: 1, border: '1px solid', borderColor: 'primary.200' }}>
        <Typography variant="body2" color="primary.main" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <HourglassEmpty fontSize="small" />
          <strong>État actuel :</strong> {workflow.statut_actuel === 'APPROUVEE' ? '✅ Demande approuvée' : workflow.statut_actuel === 'REJETE' ? '❌ Demande rejetée' : `En attente de validation par ${STEPS[activeStep]?.label || '...'}`}
        </Typography>
      </Box>
    </Paper>
  );
};

export default WorkflowValidation;