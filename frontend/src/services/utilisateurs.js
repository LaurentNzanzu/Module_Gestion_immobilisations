// frontend/src/services/utilisateurs.js
import api from './api';

export const utilisateursService = {
    // Récupérer tous les utilisateurs
    getAll: async () => {
        const response = await api.get('/utilisateurs');
        return response.data;
    },

    // Récupérer un utilisateur par ID
    getById: async (id) => {
        const response = await api.get(`/utilisateurs/${id}`);
        return response.data;
    },

    // Créer un utilisateur
    create: async (data) => {
        const response = await api.post('/utilisateurs', data);
        return response.data;
    },

    // Mettre à jour
    update: async (id, data) => {
        const response = await api.put(`/utilisateurs/${id}`, data);
        return response.data;
    },

    // Supprimer
    delete: async (id) => {
        const response = await api.delete(`/utilisateurs/${id}`);
        return response.data;
    },
     
    // ✅ CHANGER LE MOT DE PASSE (avec vérification de l'ancien)
    changePassword: async (data) => {
        // Le backend attend { ancien_mot_de_passe, nouveau_mot_de_passe }
        const response = await api.put('/auth/me/password', {
            ancien_mot_de_passe: data.ancien_mot_de_passe,
            nouveau_mot_de_passe: data.nouveau_mot_de_passe
        });
        return response.data;
    },
    
    // ✅ RÉINITIALISER LE MOT DE PASSE (mot de passe oublié)
    forgotPassword: async (email) => {
        const response = await api.post('/auth/forgot-password', { email });
        return response.data;
    },
    
    // ✅ RÉINITIALISER LE MOT DE PASSE AVEC TOKEN
    resetPassword: async (token, nouveau_mot_de_passe) => {
        const response = await api.post('/auth/reset-password', { 
            token, 
            nouveau_mot_de_passe 
        });
        return response.data;
    },
    
    verifyResetToken: async (token) => {
        const response = await api.get(`/auth/verify-token/${token}`);
        return response.data;
    },
    
    toggleActif: async (id) => {
        const response = await api.patch(`/utilisateurs/${id}/toggle-actif`);
        return response.data;
    }
};