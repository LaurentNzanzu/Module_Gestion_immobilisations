// frontend/src/services/auth.js
import api from './api';

const authService = {
  login: async (email, mot_de_passe) => {
    try {
      const response = await api.post('/auth/login', null, {
        params: { email, mot_de_passe }
      });

      const token = response.data.token;
      const user = response.data.user;
      
      if (token && user) {
        localStorage.setItem('access_token', token.access_token);
        localStorage.setItem('refresh_token', token.refresh_token);
        localStorage.setItem('user', JSON.stringify(user));
      }

      return { success: true, data: response.data };
    } catch (error) {
      console.error('Erreur login:', error);
      return {
        success: false,
        error: error.response && error.response.data && error.response.data.detail 
          ? error.response.data.detail 
          : 'Erreur de connexion'
      };
    }
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Erreur logout:', error);
    } finally {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
    }
  },

  getCurrentUser: async () => {
    try {
      const response = await api.get('/auth/me');
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response && error.response.data && error.response.data.detail
          ? error.response.data.detail
          : 'Erreur de récupération'
      };
    }
  },

  isAuthenticated: () => {
    return !!localStorage.getItem('access_token');
  },

  getUser: () => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch (e) {
        return null;
      }
    }
    return null;
  },

  hasRole: (role) => {
    const user = authService.getUser();
    if (!user || !user.roles) return false;
    // ✅ Remplacer ?. par vérification classique
    return user.roles.indexOf && user.roles.indexOf(role) !== -1;
  },

  hasAnyRole: (roles) => {
    const user = authService.getUser();
    if (!user || !user.roles) return false;
    // ✅ Boucle classique au lieu de .some() avec optional chaining
    for (let i = 0; i < roles.length; i++) {
      if (user.roles.indexOf && user.roles.indexOf(roles[i]) !== -1) {
        return true;
      }
    }
    return false;
  }
};

export default authService;