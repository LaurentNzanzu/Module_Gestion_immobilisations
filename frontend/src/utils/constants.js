// frontend/src/utils/constants.js

// ... autres constantes existantes ...

// États des biens
export const ETAT_BIEN_COLORS = {
  neuf: '#4caf50',        // Vert
  bon: '#8bc34a',         // Vert clair
  usage: '#ff9800',       // Orange
  panne: '#f44336',       // Rouge
  reforme: '#9e9e9e',     // Gris
  maintenance: '#2196f3'  // Bleu
};

// Labels des types de biens
export const TYPE_BIEN_LABELS = {
  vehicule: 'Véhicule',
  machine: 'Machine',
  ordinateur: 'Ordinateur',
  bien: 'Bien générique'
};

// Options d'état pour les formulaires
export const ETAT_BIEN_OPTIONS = [
  { value: 'neuf', label: 'Neuf' },
  { value: 'bon', label: 'Bon état' },
  { value: 'usage', label: 'En usage' },
  { value: 'panne', label: 'En panne' },
  { value: 'reforme', label: 'Réformé' },
  { value: 'maintenance', label: 'En maintenance' }
];

// Types de biens disponibles
export const TYPE_BIEN_OPTIONS = [
  { value: 'vehicule', label: 'Véhicule' },
  { value: 'machine', label: 'Machine' },
  { value: 'ordinateur', label: 'Ordinateur' }
];