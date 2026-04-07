// frontend/src/routes/ProtectedRoute.jsx
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { authenticated, user, loading } = useAuth();
  const location = useLocation();

  console.log('🔍 ProtectedRoute - État:', { authenticated, user, loading, allowedRoles });

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Chargement...</p>
      </div>
    );
  }

  if (!authenticated) {
    console.log('❌ Non authentifié - Redirection vers login');
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // ✅ Si aucun rôle n'est requis, accès accordé
  if (!allowedRoles || allowedRoles.length === 0) {
    console.log('✅ Accès accordé - Aucun rôle requis');
    return children;
  }

  // ✅ Vérification des rôles avec normalisation
  let userRoles = [];
  
  if (user) {
    if (Array.isArray(user.roles)) {
      userRoles = user.roles;
    } else if (typeof user.roles === 'string') {
      userRoles = [user.roles];
    } else if (user.role) {
      userRoles = [user.role];
    }
  }
  
  // ✅ Normalisation des rôles
  userRoles = userRoles.map(r => String(r).trim().toUpperCase());
  const normalizedAllowedRoles = allowedRoles.map(r => String(r).trim().toUpperCase());
  
  // ✅ Vérifier si l'utilisateur a au moins un des rôles requis
  const hasAccess = normalizedAllowedRoles.some(allowedRole => 
    userRoles.includes(allowedRole)
  );
  
  console.log('🔍 Vérification accès:', {
    userRoles,
    normalizedAllowedRoles,
    hasAccess
  });
  
  if (!hasAccess) {
    console.log('❌ Accès refusé - Rôles insuffisants');
    return <Navigate to="/unauthorized" replace />;
  }
  
  console.log('✅ Accès accordé - Rôles valides');
  return children;
};

export default ProtectedRoute;