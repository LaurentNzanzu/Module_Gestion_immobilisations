// frontend/src/services/auth.js
import api from './api';

const authService = {
  login: async (email, mot_de_passe) => {
    try {
      const response = await api.post('/auth/login', null, {
        params: { email, mot_de_passe }
      });

      console.log('✅ Login response:', response.data);
      
      // ✅ Stocker les tokens
      if (response.data.token) {
        localStorage.setItem('access_token', response.data.token.access_token);
        localStorage.setItem('refresh_token', response.data.token.refresh_token);
      }
      
      // ✅ Stocker l'utilisateur avec rôles normalisés
      if (response.data.user) {
        // ✅ S'assurer que les rôles sont un tableau
        let userData = { ...response.data.user };
        if (userData.roles && typeof userData.roles === 'string') {
          userData.roles = [userData.roles];
        } else if (!userData.roles && userData.role) {
          userData.roles = [userData.role];
        } else if (!userData.roles) {
          userData.roles = [];
        }
        
        localStorage.setItem('user', JSON.stringify(userData));
      }

      return { success: true, data: response.data };
    } catch (error) {
      console.error('Erreur login:', error);
      return {
        success: false,
        error: error.response?.data?.detail || 'Erreur de connexion'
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
      
      // ✅ Normaliser les rôles
      let userData = { ...response.data };
      if (userData.roles && typeof userData.roles === 'string') {
        userData.roles = [userData.roles];
      } else if (!userData.roles && userData.role) {
        userData.roles = [userData.role];
      } else if (!userData.roles) {
        userData.roles = [];
      }
      
      return { success: true, data: userData };
    } catch (error) {
      console.error('Erreur getCurrentUser:', error);
      return {
        success: false,
        error: error.response?.data?.detail || 'Erreur de récupération'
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
        const user = JSON.parse(userStr);
        // ✅ Normaliser les rôles
        if (user.roles && typeof user.roles === 'string') {
          user.roles = [user.roles];
        }
        return user;
      } catch (e) {
        return null;
      }
    }
    return null;
  },

  hasRole: (role) => {
    const user = authService.getUser();
    if (!user || !user.roles || !Array.isArray(user.roles)) return false;
    
    const normalizedRole = String(role).trim().toUpperCase();
    return user.roles.some(r => String(r).trim().toUpperCase() === normalizedRole);
  },

  hasAnyRole: (roles) => {
    const user = authService.getUser();
    if (!user || !user.roles || !Array.isArray(user.roles)) return false;
    
    if (!Array.isArray(roles)) roles = [roles];
    const normalizedRoles = roles.map(r => String(r).trim().toUpperCase());
    
    return normalizedRoles.some(role => 
      user.roles.some(r => String(r).trim().toUpperCase() === role)
    );
  }
};

export default authService;