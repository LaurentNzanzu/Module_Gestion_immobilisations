// frontend/src/services/ia.js
import api from './api';

const BASE_URL = '/ia';

export const iaService = {
    getHealthScore: async (bienId) => {
        const response = await api.get(`${BASE_URL}/health-score/${bienId}`);
        return response.data;
    },
    getRecommandationsParc: async () => {
        const response = await api.get(`${BASE_URL}/recommandations/parc`);
        return response.data;
    },
    getPredictionPanne: async (bienId) => {
        const response = await api.get(`${BASE_URL}/predictions/panne/${bienId}`);
        return response.data;
    },
    getAlertesAchat: async () => {
        const response = await api.get(`${BASE_URL}/pieces/alertes-achat`);
        return response.data;
    },
    getDecisionStrategique: async (bienId) => {
        const response = await api.get(`${BASE_URL}/decision/${bienId}`);
        return response.data;
    },
    scanPiece: async (imageData) => {
        const response = await api.post(`${BASE_URL}/pieces/scan`, imageData);
        return response.data;
    }
};

export default iaService;