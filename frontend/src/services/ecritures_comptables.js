import api from './api';

const BASE_URL = '/ecritures';

export const ecrituresService = {
  /**
   * Récupère toutes les écritures comptables (historique complet)
   * Utilisé pour la page "Écritures comptables" (liste principale)
   */
  getAll: async (params = {}) => {
    const response = await api.get(BASE_URL, { params });
    return response.data;
  },

  /**
   * Récupère uniquement les écritures non validées
   * Utile pour le tableau de bord ou les alertes
   */
  getNonValidees: async () => {
    const response = await api.get(`${BASE_URL}/non-validees`);
    return response.data;
  },

  /**
   * Récupère le détail d'une écriture spécifique
   * Utilisé si vous cliquez sur une écriture pour voir les détails
   */
  getById: async (id) => {
    const response = await api.get(`${BASE_URL}/${id}`);
    return response.data;
  },

  /**
   * Valide une écriture comptable (Action du comptable)
   */
  valider: async (id) => {
    const response = await api.post(`${BASE_URL}/${id}/valider`);
    return response.data;
  }
};