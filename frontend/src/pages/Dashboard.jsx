import React from 'react';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import {
  UsersIcon,
  CubeIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  CurrencyDollarIcon,
  ChartBarIcon,
  WrenchScrewdriverIcon,
  ClockIcon,
  DocumentTextIcon,
} from '@heroicons/react/24/outline';

const Dashboard = () => {
  const { user } = useAuth();

  const getWelcomeMessage = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Bon matin';
    if (hour < 18) return 'Bon après-midi';
    return 'Bonsoir';
  };

  // Récupération du rôle correctement
  const userRole = user?.roles?.[0] || user?.role || 'TECHNICIEN';
  
  // Configuration des widgets par rôle
  const widgetsConfig = {
    ADMIN: [
      { title: 'Utilisateurs actifs', value: '24', icon: UsersIcon, color: 'bg-blue-500' },
      { title: 'Biens enregistrés', value: '156', icon: CubeIcon, color: 'bg-green-500' },
      { title: 'Pannes en cours', value: '3', icon: ExclamationTriangleIcon, color: 'bg-red-500' },
      { title: 'Validations', value: '7', icon: CheckCircleIcon, color: 'bg-amber-500' },
    ],
    DG: [
      { title: 'Valeur du parc', value: '2.4M €', icon: CurrencyDollarIcon, color: 'bg-emerald-500' },
      { title: 'Taux utilisation', value: '87%', icon: ChartBarIcon, color: 'bg-blue-500' },
      { title: 'Alertes', value: '2', icon: ExclamationTriangleIcon, color: 'bg-orange-500' },
      { title: 'Renouvellements', value: '5', icon: CubeIcon, color: 'bg-purple-500' },
    ],
    COMPTABLE: [
      { title: 'Amortissements', value: '12.5K €', icon: CurrencyDollarIcon, color: 'bg-emerald-500' },
      { title: 'Écritures', value: '8', icon: DocumentTextIcon, color: 'bg-blue-500' },
      { title: 'Validations', value: '3', icon: CheckCircleIcon, color: 'bg-amber-500' },
      { title: 'Prévisions', value: '45K €', icon: ChartBarIcon, color: 'bg-purple-500' },
    ],
    TECHNICIEN: [
      { title: 'Mes interventions', value: '5', icon: WrenchScrewdriverIcon, color: 'bg-blue-500' },
      { title: 'Pannes assignées', value: '2', icon: ExclamationTriangleIcon, color: 'bg-red-500' },
      { title: 'Maintenances', value: '3', icon: ClockIcon, color: 'bg-green-500' },
      { title: 'Pièces en stock', value: '24', icon: CubeIcon, color: 'bg-amber-500' },
    ],
    CAISSE: [
      { title: 'Paiements', value: '4', icon: CurrencyDollarIcon, color: 'bg-emerald-500' },
      { title: 'Dépenses', value: '8.2K €', icon: ChartBarIcon, color: 'bg-blue-500' },
      { title: 'Validations', value: '2', icon: CheckCircleIcon, color: 'bg-amber-500' },
      { title: 'Solde', value: '125K €', icon: CurrencyDollarIcon, color: 'bg-purple-500' },
    ],
  };

  // Récupération des widgets selon le rôle
  const widgets = widgetsConfig[userRole] || widgetsConfig.TECHNICIEN;

  return (
    <div className="p-6">
      {/* En-tête */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          {getWelcomeMessage()}, {user?.prenom || user?.nom || 'Utilisateur'} 👋
        </h1>
        <p className="text-gray-500 mt-1">
          Tableau de bord - {userRole}
        </p>
      </div>

      {/* Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {widgets.map((widget, idx) => {
          const IconComponent = widget.icon;
          return (
            <Card key={idx} className="hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-gray-900">{widget.value}</p>
                  <p className="text-sm text-gray-500 mt-1">{widget.title}</p>
                </div>
                <div className={`w-12 h-12 rounded-xl ${widget.color} flex items-center justify-center shadow-sm`}>
                  <IconComponent className="w-6 h-6 text-white" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Section principale */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="📋 Activités récentes">
          <div className="text-center py-8 text-gray-400">
            <p>Aucune activité récente à afficher</p>
          </div>
        </Card>
        <Card title="🔔 Alertes">
          <div className="text-center py-8 text-gray-400">
            <p>Aucune alerte pour le moment</p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;