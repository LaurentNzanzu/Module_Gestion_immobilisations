import React, { createContext, useState, useContext, useEffect } from 'react';
import authService from '../services/auth';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const normalizeRoles = (userData) => {
  if (!userData) return [];
  if (Array.isArray(userData.roles)) {
    return userData.roles.map(r => String(r).trim().toUpperCase());
  }
  if (userData.role && userData.role.nom) {
    return [String(userData.role.nom).trim().toUpperCase()];
  }
  if (typeof userData.role === 'string') {
    return [userData.role.trim().toUpperCase()];
  }
  return [];
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('access_token');
    if (token) {
      try {
        const result = await authService.getCurrentUser();
        if (result.success && result.data) {
          const userData = {
            ...result.data,
            roles: normalizeRoles(result.data)
          };
          setUser(userData);
          setAuthenticated(true);
          localStorage.setItem('user', JSON.stringify(userData));
        } else {
          handleLogout();
        }
      } catch (error) {
        console.error('Erreur vérification auth:', error);
        handleLogout();
      }
    }
    setLoading(false);
  };

  const login = async (email, mot_de_passe) => {
    const result = await authService.login(email, mot_de_passe);
    if (result.success && result.data && result.data.user) {
      const userData = {
        ...result.data.user,
        roles: normalizeRoles(result.data.user)
      };
      
      localStorage.clear();
      localStorage.setItem('access_token', result.data.token.access_token);
      localStorage.setItem('refresh_token', result.data.token.refresh_token);
      localStorage.setItem('user', JSON.stringify(userData));
      
      setUser(userData);
      setAuthenticated(true);
      return { success: true };
    }
    return result;
  };

  const handleLogout = async () => {
    await authService.logout();
    setUser(null);
    setAuthenticated(false);
    localStorage.clear();
  };

  const hasRole = (role) => {
    if (!user || !user.roles || !Array.isArray(user.roles)) return false;
    const normalizedRole = String(role).trim().toUpperCase();
    return user.roles.some(r => r === normalizedRole);
  };

  const hasAnyRole = (rolesList) => {
    if (!user || !user.roles || !Array.isArray(user.roles)) return false;
    return rolesList.some(role => hasRole(role));
  };

  const hasPermission = (permission) => {
    if (hasRole('ADMIN') || hasRole('DG')) return true;
    if (!user) return false;

    const permissions = {
      'view_bien': hasAnyRole(['TECHNICIEN', 'COMPTABLE', 'CAISSE']),
      'create_bien': hasAnyRole(['ADMIN', 'DG']),
      'edit_bien': hasAnyRole(['ADMIN', 'DG', 'COMPTABLE']),
      'delete_bien': hasAnyRole(['ADMIN', 'DG']),
      'view_composant': hasAnyRole(['TECHNICIEN', 'COMPTABLE']),
      'create_composant': hasAnyRole(['ADMIN', 'DG', 'COMPTABLE']),
      'edit_composant': hasAnyRole(['ADMIN', 'DG', 'COMPTABLE']),
      'delete_composant': hasAnyRole(['ADMIN', 'DG']),
      'view_piece': hasAnyRole(['TECHNICIEN', 'COMPTABLE', 'ADMIN', 'DG']),
      'create_piece': hasAnyRole(['ADMIN', 'DG', 'COMPTABLE']),
      'edit_piece': hasAnyRole(['ADMIN', 'DG', 'COMPTABLE']),
      'delete_piece': hasAnyRole(['ADMIN', 'DG']),
      'manage_stock': hasAnyRole(['ADMIN', 'DG', 'COMPTABLE']),
      'view_besoin': hasAnyRole(['TECHNICIEN', 'COMPTABLE', 'ADMIN', 'DG']),
      'create_besoin': hasAnyRole(['TECHNICIEN']),
      'validate_besoin': hasAnyRole(['DG', 'COMPTABLE', 'CAISSE']),
      'view_maintenance': hasAnyRole(['TECHNICIEN', 'COMPTABLE', 'ADMIN', 'DG']),
      'create_maintenance': hasAnyRole(['TECHNICIEN']),
      'update_maintenance': hasAnyRole(['TECHNICIEN']),
      'start_maintenance': hasAnyRole(['TECHNICIEN']),
      'complete_maintenance': hasAnyRole(['TECHNICIEN']),
      'validate_besoin': hasAnyRole(['DG', 'COMPTABLE', 'CAISSE']),
      'view_users': hasAnyRole(['ADMIN', 'DG']),
    };

    return permissions[permission] || false;
  };

  const value = {
    user,
    authenticated,
    loading,
    login,
    logout: handleLogout,
    hasRole,
    hasAnyRole,
    hasPermission,
    checkAuth
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;