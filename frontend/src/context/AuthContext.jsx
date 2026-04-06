// frontend/src/context/AuthContext.jsx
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
          // ✅ Normaliser les rôles
          const normalizedUser = normalizeUserRoles(result.data);
          setUser(normalizedUser);
          setAuthenticated(true);
          // ✅ Mettre à jour le localStorage avec les rôles normalisés
          localStorage.setItem('user', JSON.stringify(normalizedUser));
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

  // ✅ FONCTION DE NORMALISATION DES RÔLES
  const normalizeUserRoles = (userData) => {
    if (!userData) return null;
    
    let roles = [];
    
    // Cas 1: roles est un tableau
    if (Array.isArray(userData.roles)) {
      roles = userData.roles;
    }
    // Cas 2: roles est une chaîne
    else if (typeof userData.roles === 'string') {
      roles = [userData.roles];
    }
    // Cas 3: role existe (singulier)
    else if (userData.role) {
      roles = [userData.role];
    }
    
    // ✅ Normaliser chaque rôle (trim + uppercase)
    roles = roles.map(r => String(r).trim().toUpperCase());
    
    // ✅ Retourner un nouvel objet utilisateur avec les rôles normalisés
    return {
      ...userData,
      roles: roles
    };
  };

  const login = async (email, mot_de_passe) => {
    const result = await authService.login(email, mot_de_passe);
    
    if (result.success && result.data && result.data.user) {
      // ✅ Normaliser les rôles avant de stocker
      const normalizedUser = normalizeUserRoles(result.data.user);
      
      // ✅ Stocker dans le state
      setUser(normalizedUser);
      setAuthenticated(true);
      
      // ✅ Mettre à jour le localStorage avec les données normalisées
      localStorage.setItem('user', JSON.stringify(normalizedUser));
      localStorage.setItem('access_token', result.data.token.access_token);
      localStorage.setItem('refresh_token', result.data.token.refresh_token);
      
      console.log('✅ Connexion réussie - Utilisateur:', normalizedUser.email, 'Rôles:', normalizedUser.roles);
      
      return { success: true };
    }
    return result;
  };

  const handleLogout = async () => {
    await authService.logout();
    setUser(null);
    setAuthenticated(false);
    localStorage.removeItem('user');
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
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

  const value = {
    user,
    authenticated,
    loading,
    login,
    logout: handleLogout,
    hasRole,
    hasAnyRole,
    checkAuth
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;