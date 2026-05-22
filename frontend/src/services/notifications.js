import api from './api';
const BASE_URL = '/notifications';

export const notificationsService = {
    getAll: async () => {
        const res = await api.get(BASE_URL);
        return res.data;
    },
    getUnreadCount: async () => {
        const res = await api.get(`${BASE_URL}/non-lues/count`);
        return res.data.count;
    },
    markAsRead: async (id) => {
        await api.patch(`${BASE_URL}/${id}/lu`);
    },
    markAllAsRead: async () => {
        await api.post(`${BASE_URL}/tout-marquer-lu`);
    }
};