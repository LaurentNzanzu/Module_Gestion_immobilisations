// frontend/src/App.jsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Context Providers
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';

// Layouts et pages
import LoginPage from './pages/LoginPage';
import Layout from './layouts/Layout';
import ForgotPassword from './components/auth/ForgotPassword';
import ResetPassword from './components/auth/ResetPassword';
import UnauthorizedPage from './pages/UnauthorizedPage';
import ProtectedRoute from './routes/ProtectedRoute';

// Phase 2 - Biens
import ListeBiens from './components/biens/ListeBiens';
import NouveauBien from './components/biens/nouveau/NouveauBien';
import FicheBien from './components/biens/FicheBien';
import EditBien from './components/biens/EditBien';

// Phase 4 - Pannes, Pièces, Besoins
import DeclarationPanne from './components/pannes/DeclarationPanne';
import MesPannes from './components/pannes/MesPannes';
import ListePannes from './components/pannes/ListePannes';
import FichePanne from './components/pannes/FichePanne';
import PiecesRemplacees from './components/pannes/PiecesRemplacees';
import GestionPieces from './components/pieces/GestionPieces';
import ListePieces from './components/pieces/ListePieces';
import GestionStockPieces from './components/pieces/GestionStockPieces';
import NouveauBesoin from './components/besoins/NouveauBesoin';
import FicheBesoin from './components/besoins/FicheBesoin';
import ScanPiece from './components/pieces/ScanPiece';

// Phase 5 - Maintenances
import PlanningMaintenance from './components/maintenances/PlanningMaintenance';
import ListeMaintenances from './components/maintenances/ListeMaintenances';
import AlertesMaintenance from './components/maintenances/AlertesMaintenance';
import FicheMaintenance from './components/maintenances/FicheMaintenance';
import NouvelleMaintenance from './components/maintenances/NouvelleMaintenance';

// Phase 6 - Validations
import ValidationsEnAttente from './components/validations/ValidationsEnAttente';
import FicheValidation from './components/validations/FicheValidation';
import HistoriqueValidations from './components/validations/HistoriqueValidations';

// Phase 7 - Amortissements & Comptabilité
import ListeAmortissements from './components/amortissements/ListeAmortissements';
import CalculAmortissement from './components/amortissements/CalculAmortissement';
import TableauAmortissement from './components/amortissements/TableauAmortissement';
import EcrituresComptables from './components/amortissements/EcrituresComptables';
import GestionReglesAmortissement from './components/amortissements/GestionReglesAmortissement';
import FicheAmortissement from './components/amortissements/FicheAmortissement';

// Phase 8 - Mouvements
import FicheMouvement from './components/mouvements/FicheMouvement';
import HistoriqueMouvements from './components/mouvements/HistoriqueMouvements';
import ListeMouvements from './components/mouvements/ListeMouvements';
import NouveauMouvement from './components/mouvements/NouveauMouvement';

// Phase 9 - Notifications
import Notifications from './components/notifications/NotificationBell';

// Phase 10 - Dashboard
import Dashboard from './components/dashboard/Dashboard';

//phase 11 - Journal d'audit
import JournalAudit from './components/audit/JournalAudit';
import FicheAudit from './components/audit/FICHEaudit';
import HistoriqueModifications from './components/audit/HistoriqueModifications';
import GestionUtilisateurs from './components/utilisateurs/GestionUtilisateurs';

//phase 12 - rapports et statistiques
import ExportRapport from './components/rapports/ExportRapport';
import RapportsFinanciers from './components/rapports/RapportsFinanciers';
import RapportsTechniques from './components/rapports/RapportsTechniques';
import RapportsAmortissements from './components/rapports/RapportsAmortissements';

//phase 13 ia 
import AideDecision from './components/ia/AideDecision';
import IADecisionWidget from './components/dashboard/widgets/IADecisionWidget';
import AlertesAchatPage from './components/ia/AlertesAchatPage';
import AssistantPage from './pages/AssistantPage';

//phase 14 - prints pdf
import PrintFicheBien from './components/prints/PrintFicheBien';

//parametres
import Profil from './components/profil/Profil';
import Parametres from './components/parametres/Parametres';

function App() {
  return (
    <Router>
      <AuthProvider>
        <LanguageProvider>
          <Routes>
            {/* Routes publiques */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            {/* Routes protégées */}
            <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route index element={<Navigate to="/dashboard" replace />} />

              {/* PHASE 10: DASHBOARD */}
              <Route path="dashboard" element={<Dashboard />} />

              {/* PHASE 2: BIENS */}
              <Route path="biens" element={<ListeBiens />} />
              <Route path="biens/nouveau" element={<NouveauBien />} />
              <Route path="biens/:id" element={<FicheBien />} />
              <Route path="biens/:id/edit" element={<EditBien />} />

              {/* PHASE 4: PANNES & BESOINS */}
              <Route path="pannes" element={<ListePannes />} />
              <Route path="pannes/declarer" element={<DeclarationPanne />} />
              <Route path="pannes/mes-pannes" element={<MesPannes />} />
              <Route path="pannes/:id" element={<FichePanne />} />
              <Route path="pannes/:id/pieces" element={<PiecesRemplacees />} />
              <Route path="scan" element={<ScanPiece />} />
              
              <Route path="besoins/nouveau" element={<NouveauBesoin />} />
              <Route path="besoins/:id" element={<FicheBesoin />} />

              {/* PHASE 4: PIÈCES */}
              <Route path="pieces" element={<GestionPieces />} />
              <Route path="pieces/catalogue" element={<ListePieces />} />
              <Route path="pieces/stock" element={<GestionStockPieces />} />

              {/* PHASE 5: MAINTENANCES */}
              <Route path="maintenances" element={<PlanningMaintenance />} />
              <Route path="maintenances/planning" element={<PlanningMaintenance />} />
              <Route path="maintenances/nouveau" element={<NouvelleMaintenance />} />
              <Route path="maintenances/liste" element={<ListeMaintenances />} />
              <Route path="maintenances/alertes" element={<AlertesMaintenance />} />
              <Route path="maintenances/:id" element={<FicheMaintenance />} />
              <Route path="maintenances/mes-maintenances" element={<PlanningMaintenance filter="mes" />} />
              <Route path="maintenances/a-venir" element={<PlanningMaintenance filter="a-venir" />} />
              <Route path="maintenances/en-retard" element={<PlanningMaintenance filter="en-retard" />} />

              {/* PHASE 6: VALIDATIONS */}
              <Route path="validations" element={<ValidationsEnAttente />} />
              <Route path="validations/:id" element={<FicheValidation />} />
              <Route path="validations/historique" element={<HistoriqueValidations />} />

              {/* PHASE 7: AMORTISSEMENTS */}
              <Route path="amortissements" element={<ListeAmortissements />} />
              <Route path="amortissements/nouveau" element={<CalculAmortissement />} />
              <Route path="amortissements/tableau/:id" element={<TableauAmortissement />} />
              <Route path="amortissements/ecritures" element={<EcrituresComptables />} />
              <Route path="amortissements/regles" element={<GestionReglesAmortissement />} />
              <Route path="amortissements/fiche/:id" element={<FicheAmortissement />} />

              {/* PHASE 8: MOUVEMENTS */}
              <Route path="mouvements/:id" element={<FicheMouvement />} />
              <Route path="mouvements/historique" element={<HistoriqueMouvements />} />
              <Route path="mouvements/liste" element={<ListeMouvements />} />
              <Route path="mouvements/nouveau" element={<NouveauMouvement />} />
              
              {/* PHASE 9: NOTIFICATIONS */}
              <Route path="notifications" element={<Notifications />} />

              {/* PHASE 11: JOURNAL D'AUDIT */}
              <Route path="audit/journal-audit" element={<JournalAudit />} />
              <Route path="audit/fiche-audit" element={<JournalAudit />} />
              <Route path="audit/historique" element={<JournalAudit />} />

              {/* GESTION UTILISATEURS */}
              <Route path="utilisateurs" element={<GestionUtilisateurs />} />

              {/* PHASE 12: RAPPORTS & STATISTIQUES */}
              <Route path="rapports" element={<ExportRapport />} />
              <Route path="rapports/financiers" element={<RapportsFinanciers />} />
              <Route path="rapports/techniques" element={<RapportsTechniques />} />
              <Route path="rapports/amortissements" element={<RapportsAmortissements />} />
              
              {/* PHASE 13: IA DECISION */}
              <Route path="ia/aide-decision" element={<AideDecision />} />  
              <Route path="ia/alertes-achat" element={<AlertesAchatPage />} />
              <Route path="ia/assistant" element={<AssistantPage />} />
              
              {/* PHASE 14: PRINTS PDF */}
              <Route path="prints/fiche-bien/:id" element={<PrintFicheBien />} />
              
              {/* Paramètres */}
              <Route path="profil" element={<Profil />} />
              <Route path="parametres" element={<Parametres />} />
            </Route>

            {/* 404 */}
            <Route path="*" element={<Navigate to="/unauthorized" replace />} />
          </Routes>
        </LanguageProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;