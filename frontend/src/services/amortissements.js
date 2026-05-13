import api from './api';

const BASE_URL = '/amortissements';

export const amortissementsService = {
    getByBien: async (bienId) => {
        const response = await api.get(`${BASE_URL}/bien/${bienId}`);
        return response.data;
    },

    create: async (data) => {
        const response = await api.post(BASE_URL, data);
        return response.data;
    },

    getPlan: async (bienId) => {
        const response = await api.get(`${BASE_URL}/plan/${bienId}`);
        return response.data;
    },

    getAll: async (params = {}) => {
        const response = await api.get(BASE_URL, { params });
        return response.data;
    },

    getStatistics: async (annee = null) => {
        const url = annee ? `${BASE_URL}/statistiques?annee=${annee}` : `${BASE_URL}/statistiques`;
        const response = await api.get(url);
        return response.data;
    },

    getEcartsFiscaux: async (annee) => {
        const response = await api.get(`${BASE_URL}/ecarts-fiscaux?annee=${annee}`);
        return response.data;
    },

    getAmortissementComposants: async (bienId, exercice) => {
        const response = await api.get(`${BASE_URL}/composants/${bienId}?exercice=${exercice}`);
        return response.data;
    }
};