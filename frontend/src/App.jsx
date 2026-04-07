// frontend/src/App.jsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Contexte d'authentification
import { AuthProvider } from './context/AuthContext';

// Pages publiques
import LoginPage from './pages/LoginPage';
import UnauthorizedPage from './pages/UnauthorizedPage';

// Pages protégées
import Dashboard from './pages/Dashboard';

// Layout et protection des routes
import Layout from './components/common/Layout';
import ProtectedRoute from './routes/ProtectedRoute';

// Styles globaux
import './styles/main.css';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* ==================== ROUTES PUBLIQUES ==================== */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* ==================== ROUTES PROTÉGÉES AVEC LAYOUT ==================== */}
          <Route
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <Layout />
              </ProtectedRoute>
            }
          >
            {/* Redirection racine vers dashboard */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            
            {/* Dashboard principal */}
            <Route path="/dashboard" element={<Dashboard />} />
            
            {/* ==================== AUTRES ROUTES À AJOUTER ICI ==================== */}
            {/* Utilisateurs (Admin uniquement) */}
            {/* <Route path="/utilisateurs" element={<ListeUtilisateurs />} /> */}
            {/* <Route path="/utilisateurs/nouveau" element={<NouveauUtilisateur />} /> */}
            {/* <Route path="/utilisateurs/:id" element={<FicheUtilisateur />} /> */}
            
            {/* Biens */}
            {/* <Route path="/biens" element={<ListeBiens />} /> */}
            {/* <Route path="/biens/nouveau" element={<NouveauBien />} /> */}
            {/* <Route path="/biens/:id" element={<FicheBien />} /> */}
            
            {/* Pannes */}
            {/* <Route path="/pannes" element={<ListePannes />} /> */}
            {/* <Route path="/pannes/declaration" element={<DeclarationPanne />} /> */}
            
            {/* Maintenances */}
            {/* <Route path="/maintenances" element={<PlanningMaintenance />} /> */}
            
            {/* Amortissements */}
            {/* <Route path="/amortissements" element={<ListeAmortissements />} /> */}
            
            {/* Validations */}
            {/* <Route path="/validations" element={<ValidationsEnAttente />} /> */}
            
            {/* Rapports */}
            {/* <Route path="/rapports" element={<RapportsFinanciers />} /> */}
            
            {/* Audit */}
            {/* <Route path="/audit" element={<JournalAudit />} /> */}
            
            {/* Paramètres (Admin) */}
            {/* <Route path="/parametres" element={<ParametresSysteme />} /> */}
          </Route>

          {/* ==================== ROUTE 404 ==================== */}
          <Route path="*" element={<Navigate to="/unauthorized" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;