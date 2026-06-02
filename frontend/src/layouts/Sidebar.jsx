// frontend/src/components/common/Sidebar.jsx
import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  HomeIcon, 
  UserGroupIcon, 
  TagIcon, 
  ExclamationTriangleIcon, 
  WrenchScrewdriverIcon, 
  ChartBarIcon, 
  CheckCircleIcon, 
  DocumentTextIcon, 
  EyeIcon, 
  Cog6ToothIcon,
  ArrowPathIcon,
  Squares2X2Icon,
  LifebuoyIcon
} from '@heroicons/react/24/outline';

const Sidebar = () => {
  const location = useLocation();
  const { user, hasRole } = useAuth();
  const [openMenus, setOpenMenus] = useState({});

  // Gestion de l'ouverture/fermeture des sous-menus
  const toggleMenu = (menuName) => {
    setOpenMenus(prev => ({
      ...prev,
      [menuName]: !prev[menuName]
    }));
  };

  // Fermer les menus lors de la navigation
  useEffect(() => {
    const handleRouteChange = () => {
      setOpenMenus({});
    };

    handleRouteChange();
  }, [location.pathname]);

  // Vérifie si le chemin actuel correspond à l'item de menu
  const isActive = (path) => {
    return location.pathname === path;
  };

  // Vérifie si un sous-chemin est actif pour ouvrir le menu parent
  const isSubmenuActive = (paths) => {
    return paths.some(path => location.pathname.startsWith(path));
  };

  // Définition des items de menu
  const menuItems = [
    {
      title: 'Tableau de bord',
      path: '/dashboard',
      icon: HomeIcon,
      roles: ['ADMIN', 'DG', 'COMPTABLE', 'TECHNICIEN', 'CAISSE']
    },
    {
      title: 'Utilisateurs',
      path: '/utilisateurs',
      icon: UserGroupIcon,
      roles: ['ADMIN']
    },
    {
      title: 'Biens',
      icon: TagIcon,
      roles: ['ADMIN', 'DG', 'COMPTABLE', 'TECHNICIEN'],
      children: [
        { title: 'Tous les biens', path: '/biens', roles: ['ADMIN', 'DG', 'COMPTABLE', 'TECHNICIEN'] },
        { title: 'Ajouter un bien', path: '/biens/nouveau', roles: ['ADMIN'] },
        // Gestion des pièces déplacée ici, comme demandé précédemment
        { title: 'Gestion des pièces', path: '/pieces', roles: ['ADMIN', 'COMPTABLE'] },
      ]
    },
    {
      title: 'Pannes',
      icon: ExclamationTriangleIcon,
      roles: ['ADMIN', 'TECHNICIEN', 'DG'],
      children: [
        { title: 'Déclarer une panne', path: '/pannes/declarer', roles: ['TECHNICIEN', 'ADMIN'] },
        { title: 'Mes interventions', path: '/pannes/mes-pannes', roles: ['TECHNICIEN', 'ADMIN', 'DG'] },
        { title: 'Toutes les pannes', path: '/pannes', roles: ['ADMIN', 'DG'] },
      ]
    },
    {
      title: 'Maintenances',
      path: '/maintenances',
      icon: WrenchScrewdriverIcon,
      roles: ['ADMIN', 'TECHNICIEN']
    },
    {
      title: 'Amortissements',
      path: '/amortissements',
      icon: ChartBarIcon,
      roles: ['ADMIN', 'COMPTABLE']
    },
    {
      title: 'Validations',
      path: '/validations',
      icon: CheckCircleIcon,
      roles: ['ADMIN', 'DG', 'COMPTABLE']
    },
    {
      title: 'Mouvements',
      path: '/mouvements',
      icon: ArrowPathIcon, // Icône pour les mouvements
      roles: ['ADMIN', 'TECHNICIEN', 'COMPTABLE']
    },
    {
      title: 'Rapports',
      path: '/rapports',
      icon: DocumentTextIcon,
      roles: ['ADMIN', 'DG', 'COMPTABLE']
    },
    {
      title: 'Audit & Conformité',
      icon: EyeIcon,
      roles: ['ADMIN', 'DG'],
      children: [
        { title: 'Journal d\'Audit', path: '/audit/journal-audit', roles: ['ADMIN', 'DG'] },
        { title: 'Historique des Modifications', path: '/audit/historique', roles: ['ADMIN', 'DG'] },
      ]
    },
    // Nouveau groupe : Intelligence Artificielle (IA)
    {
      title: 'IA Décision',
      icon: Squares2X2Icon, // Icône représentant l'IA ou l'analyse
      roles: [ 'DG', 'COMPTABLE'],
      children: [
        {
          title: 'Aide à la Décision',
          path: '/ia/aide-decision',
          roles: [ 'DG', 'COMPTABLE'],
          // Remarque : La permission 'view_ia_decision' devra être gérée dans AuthContext si ce n'est pas déjà fait
        },
        {
          title: 'Scanner une Pièce',
          path: '/ia/scan-piece',
          roles: ['TECHNICIEN', ],
          // Remarque : La permission 'scan_piece' devra être gérée dans AuthContext si ce n'est pas déjà fait
        }
      ]
    },
    {
      title: 'Support',
      path: '/support',
      icon: LifebuoyIcon,
      roles: ['ADMIN', 'DG', 'COMPTABLE', 'TECHNICIEN', 'CAISSE']
    },
    {
      title: 'Paramètres',
      path: '/parametres',
      icon: Cog6ToothIcon,
      roles: ['ADMIN']
    },
  ];

  // Filtrer les items en fonction du rôle de l'utilisateur
  const filteredMenuItems = menuItems.filter(item => 
    hasRole(item.roles) || item.roles.length === 0
  ).map(item => ({
    ...item,
    children: item.children ? item.children.filter(child => hasRole(child.roles) || child.roles.length === 0) : []
  }));

  return (
    <div className="fixed inset-y-0 left-0 z-20 w-64 bg-white border-r border-gray-200 flex flex-col">
      <div className="flex items-center justify-center h-16 px-4 bg-primary-600">
        <span className="text-xl font-bold text-white">OKAPI</span>
      </div>
      
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {filteredMenuItems.map((item) => (
          <div key={item.title}>
            {item.children && item.children.length > 0 ? (
              <div>
                <button
                  onClick={() => toggleMenu(item.title)}
                  className={`w-full flex items-center justify-between px-4 py-2 text-sm font-medium rounded-lg ${
                    isSubmenuActive(item.children.map(c => c.path))
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center">
                    {item.icon && <item.icon className="w-5 h-5 mr-3" />}
                    <span>{item.title}</span>
                  </div>
                  <svg
                    className={`w-4 h-4 ml-2 transform transition-transform ${
                      openMenus[item.title] ? 'rotate-90' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
                {openMenus[item.title] && (
                  <div className="pl-8 mt-1 space-y-1">
                    {item.children.map((child) => (
                      <NavLink
                        key={child.title}
                        to={child.path}
                        className={({ isActive }) =>
                          `block px-4 py-2 text-sm rounded-lg ${
                            isActive(child.path)
                              ? 'bg-primary-100 text-primary-700'
                              : 'text-gray-600 hover:bg-gray-100'
                          }`
                        }
                      >
                        {child.title}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center px-4 py-2 text-sm font-medium rounded-lg ${
                    isActive
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`
                }
              >
                {item.icon && <item.icon className="w-5 h-5 mr-3" />}
                <span>{item.title}</span>
              </NavLink>
            )}
          </div>
        ))}
      </nav>
    </div>
  );
};

export default Sidebar;