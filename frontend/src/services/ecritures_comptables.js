import api from './api';

const BASE_URL = '/ecritures';

export const ecrituresService = {
    getAll: async (params = {}) => {
        const response = await api.get(BASE_URL, { params });
        return response.data;
    },

    getNonValidees: async () => {
        const response = await api.get(`${BASE_URL}/non-validees`);
        return response.data;
    },

    getById: async (id) => {
        const response = await api.get(`${BASE_URL}/${id}`);
        return response.data;
    },

    valider: async (id) => {
        const response = await api.post(`${BASE_URL}/${id}/valider`);
        return response.data;
    }
};