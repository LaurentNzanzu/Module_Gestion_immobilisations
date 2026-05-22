import api from './api';

export const auditService = {
    getLogs: async (params = {}) => {
        const response = await api.get('/audit/', { params });
        return response.data;
    },
    getUserHistory: async (userId, limit = 100) => {
        const response = await api.get(`/audit/user/${userId}`, { params: { limit } });
        return response.data;
    },
    getRecordHistory: async (tableName, recordId, limit = 50) => {
        const response = await api.get(`/audit/table/${tableName}/${recordId}`, { params: { limit } });
        return response.data;
    }
};