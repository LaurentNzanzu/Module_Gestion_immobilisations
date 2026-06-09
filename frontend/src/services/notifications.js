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
    markAsRead: async (id_notification) => {  // ← Changé le nom du paramètre
        await api.patch(`${BASE_URL}/${id_notification}/lu`);  // ← URL corrigée
    },
    markAllAsRead: async () => {
        await api.post(`${BASE_URL}/tout-marquer-lu`);
    }
};