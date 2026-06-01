import api from './api';

export const auditService = {
  getLogs: async (params = {}) => {
    // ✅ Supprimer les dates vides pour éviter la requête avec "" (422)
    const filteredParams = {};
    for (const [key, value] of Object.entries(params)) {
      if (value !== '' && value !== null && value !== undefined) {
        filteredParams[key] = value;
      }
    }
    const response = await api.get('/audit/', { params: filteredParams });
    return response.data;
  },

  getLogById: async (logId) => {
    const response = await api.get(`/audit/${logId}`);
    return response.data;
  },

  getHistoriqueEnregistrement: async (table, id) => {
    const response = await api.get(`/audit/${table}/${id}/historique`);
    return response.data;
  }
};