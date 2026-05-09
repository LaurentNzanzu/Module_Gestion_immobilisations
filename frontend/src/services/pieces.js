import api from './api';
export const piecesService = {
  getAll: async (params = {}) => {
    const response = await api.get('/pieces', { params });
    return response.data;
  },
  getById: async (pieceId) => {
    const response = await api.get(`/pieces/${pieceId}`);
    return response.data;
  },
  create: async (data) => {
    const response = await api.post('/pieces', data);
    return response.data;
  },
  update: async (pieceId, data) => {
    const response = await api.put(`/pieces/${pieceId}`, data);
    return response.data;
  },
  delete: async (pieceId) => {
    await api.delete(`/pieces/${pieceId}`);
  }
};