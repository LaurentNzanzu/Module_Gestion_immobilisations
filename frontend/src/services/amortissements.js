import api from './api';

const BASE_URL = '/amortissements';

export const amortissementsService = {
  /**
   * Récupère l'historique des amortissements pour un bien spécifique
   * Utilisé pour la page "Historique" ou l'onglet dans la fiche bien
   */
  getByBien: async (bienId) => {
    const response = await api.get(`${BASE_URL}/bien/${bienId}`);
    return response.data;
  },

  /**
   * Crée un nouvel amortissement (Lance le calcul)
   * Utilisé pour la page "Calculateur"
   */
  create: async (data) => {
    const response = await api.post(BASE_URL, data);
    return response.data;
  },

  /**
   * Récupère le plan d'amortissement complet (tableau prévisionnel)
   * Utilisé pour afficher le tableau détaillé après calcul
   */
  getPlan: async (bienId) => {
    const response = await api.get(`${BASE_URL}/plan/${bienId}`);
    return response.data;
  },

  /**
   * (Optionnel) Récupère la liste de tous les amortissements de l'entreprise
   * Utile pour un dashboard global
   */
  getAll: async (params = {}) => {
    const response = await api.get(BASE_URL, { params });
    return response.data;
  }
};