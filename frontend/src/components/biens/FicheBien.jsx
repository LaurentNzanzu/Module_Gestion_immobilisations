// frontend/src/components/biens/FicheBien.jsx
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Box, Paper, Typography, Grid, Chip, Divider, Button,
    IconButton, Tooltip, Alert, CircularProgress, Tabs, Tab,
    Card, CardContent, CardHeader, Avatar, LinearProgress,
    Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import {
    ArrowBack, Edit, Delete, QrCode, History, Warning,
    CheckCircle, Build, AccountBalance, CalendarToday,
    LocationOn, AttachMoney, Info, PieChart, DirectionsCar,
    Print, Calculate
} from '@mui/icons-material';
import { biensService } from '../../services/biens';
import { useAuth } from '../../hooks/useAuth';
import { formatDate, formatPrice } from '../../utils/formatters';
import { ETAT_BIEN_OPTIONS, TYPE_BIEN_LABELS } from '../../utils/constants';
import QRCodeGenerator from '../common/QRCodeGenerator';
import ConfirmDialog from '../common/ConfirmDialog';
import ComposantsList from '../composants/ComposantsList';
import AnalyseComposantsPreview from '../composants/AnalyseComposantsPreview';
import HistoriqueMouvements from '../mouvements/HistoriqueMouvements';
import CalculAmortissement from '../amortissements/CalculAmortissement';
import etatsService from '../../services/etats';

// Helper pour vérifier si une valeur est valide
const hasValidValue = (value) => {
    return value !== null && value !== undefined && value !== '' && value !== '-';
};

const FicheBien = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, hasPermission, canCreateMouvementType, hasRole } = useAuth();
    
    const [bien, setBien] = useState(null);
    const [loading, setLoading] = useState(true);
    const [printing, setPrinting] = useState(false);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState(0);
    const [qrDialogOpen, setQrDialogOpen] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState({ open: false });
    
    // État pour le modal d'amortissement
    const [showAmortissementModal, setShowAmortissementModal] = useState(false);
    const [amortissementSuccess, setAmortissementSuccess] = useState(false);

    useEffect(() => {
        fetchBien();
    }, [id]);

    const fetchBien = async () => {
        try {
            setLoading(true);
            const data = await biensService.getById(id);
            setBien(data);
            setError(null);
        } catch (err) {
            console.error('Erreur chargement bien:', err);
            setError('Impossible de charger les informations du bien');
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = () => navigate(`/biens/${id}/edit`);
    
    const handleDelete = async () => {
        try {
            await biensService.delete(id);
            navigate('/biens');
        } catch (err) {
            setError('Erreur lors de la suppression');
        }
    };

    const handleTabChange = (_, newValue) => setActiveTab(newValue);
    
    // Impression via l'API backend
    const handlePrintFiche = async () => {
        if (!bien || !bien.id_bien) {
            setError('Impossible d\'imprimer : données du bien non disponibles');
            return;
        }
        
        try {
            setPrinting(true);
            await etatsService.exportFicheBien(bien.id_bien);
        } catch (err) {
            console.error('Erreur lors de l\'impression:', err);
            setError(err.message || 'Erreur lors de la génération du PDF');
        } finally {
            setPrinting(false);
        }
    };

    // ✅ Vérifie si l'utilisateur peut calculer l'amortissement
    const canCalculateAmortissement = () => {
        // Le comptable, l'admin et le DG peuvent calculer l'amortissement
        return hasRole('COMPTABLE') || hasRole('ADMIN') || hasRole('DG');
    };

    // ✅ Ouverture du modal d'amortissement
    const handleOpenAmortissement = () => {
        setShowAmortissementModal(true);
    };

    // ✅ Fermeture du modal d'amortissement
    const handleCloseAmortissement = () => {
        setShowAmortissementModal(false);
        if (amortissementSuccess) {
            setAmortissementSuccess(false);
            // Optionnel: recharger les données du bien si nécessaire
            fetchBien();
        }
    };

    // ✅ Callback après succès du calcul d'amortissement
    const handleAmortissementSuccess = () => {
        setAmortissementSuccess(true);
        setTimeout(() => {
            setShowAmortissementModal(false);
            setAmortissementSuccess(false);
        }, 1500);
    };
    
    const getEtatInfo = (etat) => {
        return ETAT_BIEN_OPTIONS.find(o => o.value === etat) || { label: etat, color: '#9e9e9e' };
    };

    const renderSpecificFields = () => {
        if (!bien?.type_bien) return null;

        if (bien.type_bien === 'vehicule') {
            const fields = [
                { label: "Type", value: bien.type_vehicule, col: 6 },
                { label: "Marque", value: bien.marque, col: 6 },
                { label: "Modèle", value: bien.modele, col: 6 },
                { label: "Immatriculation", value: bien.immatriculation, col: 6, copy: true },
                { label: "Poids", value: bien.poids ? `${bien.poids} kg` : null, col: 4 },
                { label: "Dimensions", value: bien.dimension, col: 4 },
                { label: "Carburant", value: bien.type_de_carburant, col: 4 },
                { label: "Conso. carburant", value: bien.consommation_carburant ? `${bien.consommation_carburant} L/100km` : null, col: 6 },
                { label: "Conso. huile", value: bien.consommation_huile ? `${bien.consommation_huile} L/1000km` : null, col: 6 },
                { label: "Propulsion", value: bien.type_propulsion, col: 6 }
            ].filter(field => hasValidValue(field.value));

            if (fields.length === 0) return null;

            return (
                <Grid container spacing={2}>
                    {fields.map((field, idx) => (
                        <Grid item xs={12} md={field.col || 6} key={idx}>
                            <InfoField label={field.label} value={field.value} copy={field.copy} />
                        </Grid>
                    ))}
                </Grid>
            );
        }

        if (bien.type_bien === 'machine') {
            const fields = [
                { label: "Fabricant", value: bien.fabricant, col: 6 },
                { label: "Modèle", value: bien.modele, col: 6 },
                { label: "N° de série", value: bien.numero_serie, col: 6, copy: true },
                { label: "Puissance", value: bien.puissance ? `${bien.puissance} kW` : null, col: 6 },
                { label: "Alimentation", value: bien.type_alimentation, col: 6 },
                { label: "Tension", value: bien.tension_normal, col: 6 },
                { label: "Service affecté", value: bien.service_affecte, col: 6 },
                { label: "Responsable", value: bien.responsable, col: 6 },
                { label: "Conso. élec.", value: bien.consommation_elec ? `${bien.consommation_elec} kWh` : null, col: 6 },
                { label: "Maintenance", value: bien.frequence_maintenance, col: 6 }
            ].filter(field => hasValidValue(field.value));

            if (fields.length === 0) return null;

            return (
                <Grid container spacing={2}>
                    {fields.map((field, idx) => (
                        <Grid item xs={12} md={field.col || 6} key={idx}>
                            <InfoField label={field.label} value={field.value} copy={field.copy} />
                        </Grid>
                    ))}
                </Grid>
            );
        }

        if (bien.type_bien === 'ordinateur') {
            const fields = [
                { label: "Marque", value: bien.marque, col: 6 },
                { label: "Modèle", value: bien.modele, col: 6 },
                { label: "Processeur", value: bien.processeur, col: 6 },
                { label: "RAM", value: bien.ram, col: 6 },
                { label: "Stockage", value: bien.stockage, col: 6 },
                { label: "Adresse IP", value: bien.adresse_ip, col: 6, copy: true },
                { label: "Utilisateur affecté", value: bien.utilisateur_affecte, col: 12 }
            ].filter(field => hasValidValue(field.value));

            if (fields.length === 0) return null;

            return (
                <Grid container spacing={2}>
                    {fields.map((field, idx) => (
                        <Grid item xs={12} md={field.col || 6} key={idx}>
                            <InfoField label={field.label} value={field.value} copy={field.copy} />
                        </Grid>
                    ))}
                </Grid>
            );
        }

        return null;
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                <CircularProgress />
            </Box>
        );
    }

    if (error || !bien) {
        return (
            <Box sx={{ p: 3 }}>
                <Alert severity="error" action={
                    <Button color="inherit" size="small" onClick={() => navigate('/biens')}>
                        Retour
                    </Button>
                }>
                    {error || 'Bien non trouvé'}
                </Alert>
            </Box>
        );
    }

    const etatInfo = getEtatInfo(bien.etat);
    const ageAns = bien.date_acquisition ?
        new Date().getFullYear() - new Date(bien.date_acquisition).getFullYear() : null;

    return (
        <Box sx={{ p: 3 }}>
            {/* Modal de calcul d'amortissement */}
            <Dialog 
                open={showAmortissementModal} 
                onClose={handleCloseAmortissement}
                maxWidth="md"
                fullWidth
            >
                <DialogTitle sx={{ bgcolor: 'primary.main', color: 'white' }}>
                    Calculer l'amortissement - {bien.marque || bien.fabricant} {bien.modele}
                </DialogTitle>
                <DialogContent sx={{ p: 0 }}>
                    <CalculAmortissement 
                        bienId={parseInt(id)} 
                        onSuccess={handleAmortissementSuccess}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseAmortissement} color="inherit">
                        Fermer
                    </Button>
                </DialogActions>
            </Dialog>

            {/* En-tête */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                <IconButton onClick={() => navigate('/biens')} size="small">
                    <ArrowBack />
                </IconButton>
                <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="h4">
                        {TYPE_BIEN_LABELS[bien.type_bien]} • {bien.marque || bien.fabricant} {bien.modele}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        QR Code: {bien.qr_code}
                    </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    {/* ✅ Bouton Calculer l'amortissement - visible uniquement pour COMPTABLE, ADMIN, DG */}
                    {canCalculateAmortissement() && (
                        <Tooltip title="Calculer l'amortissement">
                            <IconButton 
                                onClick={handleOpenAmortissement} 
                                color="secondary"
                            >
                                <Calculate />
                            </IconButton>
                        </Tooltip>
                    )}
                    <Tooltip title="QR Code">
                        <IconButton onClick={() => setQrDialogOpen(true)} color="primary">
                            <QrCode />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Imprimer la fiche">
                        <IconButton 
                            onClick={handlePrintFiche} 
                            color="success"
                            disabled={printing}
                        >
                            {printing ? <CircularProgress size={24} /> : <Print />}
                        </IconButton>
                    </Tooltip>
                    {hasPermission('edit_bien') && (
                        <Tooltip title="Modifier">
                            <IconButton onClick={handleEdit} color="info">
                                <Edit />
                            </IconButton>
                        </Tooltip>
                    )}
                    {hasPermission('delete_bien') && (
                        <Tooltip title="Supprimer">
                            <IconButton onClick={() => setConfirmDelete({ open: true })} color="error">
                                <Delete />
                            </IconButton>
                        </Tooltip>
                    )}
                </Box>
            </Box>

            {/* Alertes d'état */}
            {(bien.etat === 'PANNE' || bien.etat === 'MAINTENANCE') && (
                <Alert
                    severity={bien.etat === 'PANNE' ? 'error' : 'warning'}
                    icon={bien.etat === 'PANNE' ? <Warning /> : <Build />}
                    sx={{ mb: 3 }}
                >
                    <strong>{bien.etat === 'PANNE' ? '⚠️ En panne' : '🔧 En maintenance'}</strong>
                    {bien.etat === 'PANNE'
                        ? ' Ce bien ne peut pas être utilisé. Déclarez une intervention.'
                        : ' Maintenance en cours. Prévoyez une date de retour.'}
                </Alert>
            )}

            <Grid container spacing={3}>
                {/* Colonne gauche */}
                <Grid item xs={12} lg={8}>
                    <Paper sx={{ p: 3 }}>
                        <Tabs value={activeTab} onChange={handleTabChange} sx={{ mb: 3 }} variant="scrollable" scrollButtons="auto">
                            <Tab label="Informations" />
                            <Tab label="Historique" />
                            <Tab label="Documents" />
                            <Tab label="Composants" icon={<PieChart fontSize="small" />} iconPosition="start" />
                            <Tab label="Mouvements" icon={<DirectionsCar fontSize="small" />} iconPosition="start" />
                        </Tabs>

                        {activeTab === 0 && (
                            <Box>
                                <Card variant="outlined" sx={{ mb: 3 }}>
                                    <CardHeader
                                        title="Fiche technique"
                                        avatar={<Avatar sx={{ bgcolor: 'primary.main' }}><Info fontSize="small" /></Avatar>}
                                    />
                                    <CardContent>
                                        <Grid container spacing={2}>
                                            <Grid item xs={12} md={4}>
                                                <InfoField label="Type" value={TYPE_BIEN_LABELS[bien.type_bien]} />
                                            </Grid>
                                            <Grid item xs={12} md={4}>
                                                <InfoField label="État" value={
                                                    <Chip
                                                        label={etatInfo.label}
                                                        size="small"
                                                        sx={{
                                                            bgcolor: `${etatInfo.color}20`,
                                                            color: etatInfo.color,
                                                            fontWeight: 500
                                                        }}
                                                    />
                                                } />
                                            </Grid>
                                            {hasValidValue(ageAns) && (
                                                <Grid item xs={12} md={4}>
                                                    <InfoField label="Âge" value={`${ageAns} an(s)`} />
                                                </Grid>
                                            )}
                                            {hasValidValue(bien.date_acquisition) && (
                                                <Grid item xs={12} md={6}>
                                                    <InfoField
                                                        label="Date d'acquisition"
                                                        value={formatDate(bien.date_acquisition)}
                                                        icon={<CalendarToday fontSize="small" />}
                                                    />
                                                </Grid>
                                            )}
                                            {hasValidValue(bien.prix_acquisition) && (
                                                <Grid item xs={12} md={6}>
                                                    <InfoField
                                                        label="Prix d'acquisition"
                                                        value={formatPrice(bien.prix_acquisition)}
                                                        icon={<AttachMoney fontSize="small" />}
                                                    />
                                                </Grid>
                                            )}
                                            {hasValidValue(bien.localisation) && (
                                                <Grid item xs={12}>
                                                    <InfoField
                                                        label="Localisation"
                                                        value={bien.localisation}
                                                        icon={<LocationOn fontSize="small" />}
                                                    />
                                                </Grid>
                                            )}
                                            {hasValidValue(bien.description) && (
                                                <Grid item xs={12}>
                                                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                                        Description
                                                    </Typography>
                                                    <Typography variant="body2">{bien.description}</Typography>
                                                </Grid>
                                            )}
                                        </Grid>
                                    </CardContent>
                                </Card>

                                {renderSpecificFields() && (
                                    <Card variant="outlined">
                                        <CardHeader
                                            title={`Caractéristiques ${TYPE_BIEN_LABELS[bien.type_bien]?.toLowerCase()}`}
                                            avatar={<Avatar sx={{ bgcolor: 'secondary.main' }}><Build fontSize="small" /></Avatar>}
                                        />
                                        <CardContent>
                                            {renderSpecificFields()}
                                        </CardContent>
                                    </Card>
                                )}
                            </Box>
                        )}

                        {activeTab === 1 && (
                            <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                                <History sx={{ fontSize: 48, mb: 2, opacity: 0.5 }} />
                                <Typography>Historique des interventions et modifications</Typography>
                                <Typography variant="body2" sx={{ mt: 1 }}>
                                    Fonctionnalité disponible dans la Phase 3 (Pannes & Audit)
                                </Typography>
                            </Box>
                        )}

                        {activeTab === 2 && (
                            <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                                <Info sx={{ fontSize: 48, mb: 2, opacity: 0.5 }} />
                                <Typography>Documents attachés au bien</Typography>
                                <Typography variant="body2" sx={{ mt: 1 }}>
                                    Factures, garanties, manuels (Phase 10 - Rapports)
                                </Typography>
                            </Box>
                        )}

                        {activeTab === 3 && (
                            <Box sx={{ p: 2 }}>
                                <Paper
                                    variant="outlined"
                                    sx={{
                                        p: 2,
                                        mb: 3,
                                        bgcolor: '#e8f5e9',
                                        borderColor: '#2e7d32',
                                        borderLeft: 4,
                                        borderLeftColor: '#2e7d32'
                                    }}
                                >
                                    <Typography variant="h6" color="#2e7d32" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <Build color="primary" />
                                        Décomposition du bien (Approche par composants OHADA)
                                    </Typography>
                                    <Typography variant="body2" color="#1b5e20">
                                        Ventilation conforme à l'article 38-1 de l'AUDCIF pour un amortissement différencié.
                                        Chaque composant significatif peut avoir sa propre durée d'amortissement.
                                    </Typography>
                                </Paper>
                                {bien && <AnalyseComposantsPreview bienId={bien.id_bien} />}
                                <ComposantsList
                                    bienId={bien.id_bien}
                                    readOnly={!hasPermission('edit_bien')}
                                    onRefresh={fetchBien}
                                />
                            </Box>
                        )}

                        {activeTab === 4 && (
                            <Box sx={{ p: 2 }}>
                                <Paper
                                    variant="outlined"
                                    sx={{
                                        p: 2,
                                        mb: 3,
                                        bgcolor: '#f3e5f5',
                                        borderColor: '#9c27b0',
                                        borderLeft: 4,
                                        borderLeftColor: '#9c27b0'
                                    }}
                                >
                                    <Typography variant="h6" color="#7b1fa2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <DirectionsCar color="primary" />
                                        Traçabilité des mouvements
                                    </Typography>
                                    <Typography variant="body2" color="#6a1b9a">
                                        Suivi complet des transferts, affectations, cessions et sorties du bien.
                                        Conforme aux exigences d'audit et de contrôle interne.
                                    </Typography>
                                </Paper>
                                <HistoriqueMouvements
                                    bienId={bien.id_bien}
                                    readOnly={!canCreateMouvementType('TRANSFERT')}
                                />
                            </Box>
                        )}
                    </Paper>
                </Grid>

                {/* Colonne droite */}
                <Grid item xs={12} lg={4}>
                    <Paper sx={{ p: 3, textAlign: 'center', mb: 3 }}>
                        <Typography variant="h6" gutterBottom>QR Code</Typography>
                        <Divider sx={{ mb: 2 }} />
                        <Box
                            sx={{
                                bgcolor: 'grey.100',
                                p: 2,
                                borderRadius: 2,
                                display: 'inline-block',
                                mb: 2
                            }}
                        >
                            <Typography variant="body2" fontFamily="monospace">
                                {bien.qr_code}
                            </Typography>
                        </Box>
                        <Button
                            variant="contained"
                            startIcon={<QrCode />}
                            onClick={() => setQrDialogOpen(true)}
                            fullWidth
                        >
                            Voir / Télécharger
                        </Button>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                            Scannez pour accéder à cette fiche
                        </Typography>
                    </Paper>

                    <Paper sx={{ p: 3, mb: 3 }}>
                        <Typography variant="subtitle2" gutterBottom>
                            <AccountBalance sx={{ mr: 1, verticalAlign: 'middle', fontSize: 'small' }} />
                            Valeur comptable
                        </Typography>
                        <Box sx={{ mb: 1 }}>
                            <Typography variant="h4" color="primary">
                                {formatPrice(bien.prix_acquisition)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                Valeur d'acquisition
                            </Typography>
                        </Box>
                        {hasValidValue(ageAns) && (
                            <>
                                <LinearProgress variant="determinate" value={Math.min(ageAns * 10, 100)} sx={{ mb: 1 }} />
                                <Typography variant="caption" color="text.secondary">
                                    Amortissement estimé • Calcul complet disponible dans la Phase 6
                                </Typography>
                            </>
                        )}
                    </Paper>

                    <Paper sx={{ p: 2 }}>
                        <Typography variant="subtitle2" gutterBottom>Actions rapides</Typography>
                        <Grid container spacing={1}>
                            <Grid item xs={6}>
                                <Button
                                    variant="outlined"
                                    size="small"
                                    fullWidth
                                    startIcon={<Build />}
                                    onClick={() => navigate(`/pannes/declarer?bien_id=${bien.id_bien}`)}
                                >
                                    Déclarer panne
                                </Button>
                            </Grid>
                            <Grid item xs={6}>
                                <Button
                                    variant="outlined"
                                    size="small"
                                    fullWidth
                                    startIcon={<CheckCircle />}
                                    onClick={() => navigate(`/maintenances/planning?bien_id=${bien.id_bien}`)}
                                >
                                    Planifier maintenance
                                </Button>
                            </Grid>
                            <Grid item xs={12} sx={{ mt: 1 }}>
                                <Button
                                    variant="contained"
                                    size="small"
                                    fullWidth
                                    startIcon={<DirectionsCar />}
                                    onClick={() => navigate(`/mouvements/nouveau?bien_id=${bien.id_bien}`)}
                                    disabled={!canCreateMouvementType('TRANSFERT')}
                                    sx={{ bgcolor: '#9c27b0', '&:hover': { bgcolor: '#7b1fa2' } }}
                                >
                                    + Nouveau mouvement
                                </Button>
                            </Grid>
                            {/* ✅ Bouton Calculer l'amortissement dans la colonne droite également (optionnel mais visible) */}
                            {canCalculateAmortissement() && (
                                <Grid item xs={12} sx={{ mt: 1 }}>
                                    <Button
                                        variant="contained"
                                        fullWidth
                                        startIcon={<Calculate />}
                                        onClick={handleOpenAmortissement}
                                        sx={{ bgcolor: '#ff9800', '&:hover': { bgcolor: '#f57c00' } }}
                                    >
                                        Calculer l'amortissement
                                    </Button>
                                </Grid>
                            )}
                        </Grid>
                    </Paper>
                </Grid>
            </Grid>

            <QRCodeGenerator
                bienId={bien.id_bien}
                qrCode={bien.qr_code}
                open={qrDialogOpen}
                onClose={() => setQrDialogOpen(false)}
            />

            <ConfirmDialog
                open={confirmDelete.open}
                title="Supprimer ce bien ?"
                content={`Cette action est irréversible. Le bien "${bien.marque || bien.fabricant} ${bien.modele}" et toutes ses données associées seront définitivement supprimés.`}
                onConfirm={handleDelete}
                onCancel={() => setConfirmDelete({ open: false })}
            />
        </Box>
    );
};

// Composant InfoField modifié pour ne pas afficher les valeurs vides
const InfoField = ({ label, value, icon, copy = false }) => {
    // Ne pas afficher si la valeur est vide
    if (!hasValidValue(value)) {
        return null;
    }

    const handleCopy = async () => {
        if (copy && typeof value === 'string') {
            await navigator.clipboard.writeText(value);
        }
    };
    
    // Si value est un élément React (comme Chip), le rendre directement
    if (React.isValidElement(value)) {
        return (
            <Box>
                <Typography
                    variant="caption"
                    color="text.secondary"
                    display="flex"
                    alignItems="center"
                    gap={0.5}
                    component="span"
                >
                    {icon}
                    {label}
                </Typography>
                <Box sx={{ mt: 0.5 }}>
                    {value}
                </Box>
            </Box>
        );
    }
    
    return (
        <Box>
            <Typography
                variant="caption"
                color="text.secondary"
                display="flex"
                alignItems="center"
                gap={0.5}
                component="span"
            >
                {icon}
                {label}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography
                    component="span"
                    variant="body1"
                    fontWeight={500}
                    sx={{ display: 'inline-flex', alignItems: 'center' }}
                >
                    {value}
                </Typography>
                {copy && typeof value === 'string' && value && (
                    <Tooltip title="Copier">
                        <IconButton size="small" onClick={handleCopy} sx={{ p: 0.5 }}>
                            <Info fontSize="small" />
                        </IconButton>
                    </Tooltip>
                )}
            </Box>
        </Box>
    );
};

export default FicheBien;