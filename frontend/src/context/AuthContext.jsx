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
  let roles = [];
  if (Array.isArray(userData.roles)) {
    roles = userData.roles;
  } else if (typeof userData.roles === 'string') {
    roles = [userData.roles];
  } else if (userData.role) {
    roles = [userData.role];
  } else if (userData.role_nom) {
    roles = [userData.role_nom];
  }
  return roles.map(r => String(r).trim().toUpperCase());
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
    return user.roles.some(r => String(r).trim().toUpperCase() === normalizedRole);
  };

  const hasAnyRole = (roles) => {
    if (!user || !user.roles || !Array.isArray(user.roles)) return false;
    if (!Array.isArray(roles)) roles = [roles];
    const normalizedRoles = roles.map(r => String(r).trim().toUpperCase());
    return normalizedRoles.some(role => hasRole(role));
  };

  const hasPermission = (permission) => {
    if (!user) return false;
    if (hasRole('ADMIN') || hasRole('DG')) return true;

    const permissions = {
      'view_panne': hasRole('TECHNICIEN') || hasRole('COMPTABLE'),
      'create_panne': hasRole('TECHNICIEN'),
      'update_panne': hasRole('TECHNICIEN'),
      'create_besoin': hasRole('TECHNICIEN') || hasRole('COMPTABLE'),
      'validate_besoin': hasRole('DG') || hasRole('COMPTABLE') || hasRole('CAISSE'),
      'edit_bien': hasRole('COMPTABLE') || hasRole('ADMIN'),
      'delete_bien': hasRole('ADMIN'),
      'view_composant': hasRole('COMPTABLE') || hasRole('TECHNICIEN'),
      'create_composant': hasRole('COMPTABLE'),
      'edit_composant': hasRole('COMPTABLE'),
      'delete_composant': hasRole('COMPTABLE'),
      'view_piece': hasRole('COMPTABLE') || hasRole('TECHNICIEN') || hasRole('ADMIN'),
      'create_piece': hasRole('COMPTABLE') || hasRole('ADMIN'),
      'edit_piece': hasRole('COMPTABLE') || hasRole('ADMIN'),
      'delete_piece': hasRole('ADMIN'),
      'view_maintenance': hasRole('TECHNICIEN') || hasRole('ADMIN'),
      'create_maintenance': hasRole('TECHNICIEN'),
      'update_maintenance': hasRole('TECHNICIEN'),
      'start_maintenance': hasRole('TECHNICIEN'),
      'complete_maintenance': hasRole('TECHNICIEN'),
      'report_maintenance': hasRole('TECHNICIEN'),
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