// frontend/src/routes/index.js
import ProtectedRoute from './ProtectedRoute';
import ListeBiens from '../components/biens/ListeBiens';
import NouveauBien from '../components/biens/NouveauBien';
// ... autres imports

export const protectedRoutes = [
  // ... routes existantes
  { path: '/biens', element: <ProtectedRoute permission="view_bien"><ListeBiens /></ProtectedRoute> },
  { path: '/biens/nouveau', element: <ProtectedRoute permission="create_bien"><NouveauBien /></ProtectedRoute> },
  { path: '/biens/:id', element: <ProtectedRoute permission="view_bien"><FicheBien /></ProtectedRoute> },
  { path: '/biens/:id/edit', element: <ProtectedRoute permission="edit_bien"><EditBien /></ProtectedRoute> },
];