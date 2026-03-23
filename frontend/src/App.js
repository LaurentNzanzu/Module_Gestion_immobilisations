import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// Pages
import LoginPage from './pages/LoginPage';
import ForgotPassword from './pages/ForgotPassword';
import UnauthorizedPage from './pages/UnauthorizedPage';

// Layout
import Layout from './components/Layout';

// Routes protégées
import ProtectedRoute from './routes/ProtectedRoute';

// Styles
import './styles/main.css';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Routes publiques */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* Routes protégées */}
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            
            {/* Autres routes seront ajoutées dans les phases suivantes */}
          </Route>

          {/* Route 404 */}
          <Route path="*" element={<Navigate to="/unauthorized" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

// Composant Dashboard temporaire (sera détaillé dans la phase suivante)
const Dashboard = () => {
  const { user } = useAuth();
  return (
    <div className="dashboard">
      <h1>Bienvenue {user?.prenom}</h1>
      <p>Tableau de bord - Phase 1</p>
    </div>
  );
};

export default App;