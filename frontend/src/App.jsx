// frontend/src/App.jsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// Layouts et pages
import Layout from './layouts/Layout';
import LoginPage from './pages/LoginPage';
import ForgotPassword from './components/auth/ForgotPassword';
import ResetPassword from './components/auth/ResetPassword';
import Dashboard from './pages/Dashboard';
import UnauthorizedPage from './pages/UnauthorizedPage';
import ProtectedRoute from './routes/ProtectedRoute';

// Biens
import ListeBiens from './components/biens/ListeBiens';
import NouveauBien from './components/biens/nouveau/NouveauBien';
import FicheBien from './components/biens/FicheBien';
import EditBien from './components/biens/EditBien';
//DECLARATION DE PANNE
import DeclarationPanne from './components/pannes/DeclarationPanne';
import MesPannes from './components/pannes/MesPannes';
import GestionPieces from './components/pannes/GestionPieces';
import FichePanne from './components/pannes/FichePanne';
// Phase 5 : Maintenances
import PlanningMaintenance from './components/maintenances/PlanningMaintenance';



function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Routes publiques */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* Routes protégées - Layout à l'intérieur de ProtectedRoute */}
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="biens" element={<ListeBiens />} />
            <Route path="biens/nouveau" element={<NouveauBien />} />
            <Route path="biens/:id" element={<FicheBien />} />
            <Route path="biens/:id/edit" element={<EditBien />} />
            // Phase 4 - Pannes
            <Route path="/pannes/declarer" element={<DeclarationPanne />} />
            <Route path="/pannes/mes-pannes" element={<MesPannes />} />
            <Route path="/pannes/pieces" element={<GestionPieces />} />
            <Route path="/pannes/:id" element={<FichePanne />} />
            // Phase 5 - Maintenances
            <Route path="/maintenances/planning" element={<PlanningMaintenance />} />
            // Dans vos routes protégées
            
            <Route path="/maintenances/mes-maintenances" element={<PlanningMaintenance filter="mes" />} />
            <Route path="/maintenances/a-venir" element={<PlanningMaintenance filter="a-venir" />} />
            <Route path="/maintenances/en-retard" element={<PlanningMaintenance filter="en-retard" />} />

           
          </Route>

          {/* 404 */}
          <Route path="*" element={<Navigate to="/unauthorized" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;