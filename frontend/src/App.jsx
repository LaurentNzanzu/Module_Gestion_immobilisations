// frontend/src/App.jsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';  // ← ✅ IMPORT DÉPLACÉ ICI
import LoginPage from './pages/LoginPage';
import UnauthorizedPage from './pages/UnauthorizedPage';
import ProtectedRoute from './routes/ProtectedRoute';
import './styles/main.css';

// Composant Dashboard temporaire
const Dashboard = () => {
  const { user } = useAuth();  // ← ✅ Maintenant useAuth est disponible
  
  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Bienvenue {user?.prenom} {user?.nom} 👋</h1>
        <p className="dashboard-subtitle">Tableau de bord - Phase 1</p>
      </div>
      
      {user?.roles && (
        <div className="user-roles">
          <h3>Vos rôles :</h3>
          <div className="roles-list">
            {user.roles.map((role) => (
              <span key={role} className="role-badge">{role}</span>
            ))}
          </div>
        </div>
      )}

      <div className="dashboard-content">
        <div className="info-card">
          <h3>🔐 Authentification réussie</h3>
          <p>Vous êtes connecté en tant que : <strong>{user?.email}</strong></p>
        </div>
      </div>
    </div>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Routes publiques */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* Routes protégées */}
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } 
          />

          {/* Route 404 */}
          <Route path="*" element={<Navigate to="/unauthorized" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;