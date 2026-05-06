// frontend/src/pages/UnauthorizedPage.jsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Button from '../components/ui/Button';

const UnauthorizedPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 via-white to-amber-50 p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden">
        {/* En-tête avec bandeau rouge */}
        <div className="bg-gradient-to-r from-red-500 to-amber-500 px-6 py-4">
          <div className="flex justify-center">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
              <span className="text-4xl">🔒</span>
            </div>
          </div>
        </div>

        {/* Contenu */}
        <div className="p-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Accès non autorisé
          </h1>
          <p className="text-gray-500 mb-6">
            Désolé, vous n'avez pas les permissions nécessaires pour accéder à cette page.
          </p>

          {/* Informations utilisateur */}
          {user && (
            <div className="bg-gray-50 rounded-xl p-4 mb-6 text-left">
              <p className="text-sm font-medium text-gray-700 mb-2">
                Vos rôles assignés :
              </p>
              <div className="flex flex-wrap gap-2">
                {user.roles?.map((role) => {
                  const roleColors = {
                    ADMIN: 'bg-purple-100 text-purple-700',
                    DG: 'bg-blue-100 text-blue-700',
                    COMPTABLE: 'bg-green-100 text-green-700',
                    TECHNICIEN: 'bg-orange-100 text-orange-700',
                    CAISSE: 'bg-cyan-100 text-cyan-700',
                  };
                  const colorClass = roleColors[role] || 'bg-gray-100 text-gray-700';
                  return (
                    <span
                      key={role}
                      className={`px-3 py-1 text-xs font-medium rounded-full ${colorClass}`}
                    >
                      {role}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Boutons d'action */}
          <div className="flex gap-3 justify-center">
            <Button variant="secondary" onClick={() => navigate(-1)}>
              ← Retour
            </Button>
            <Button onClick={() => navigate('/dashboard')}>
              Aller au tableau de bord
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UnauthorizedPage;