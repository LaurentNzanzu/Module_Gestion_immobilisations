import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  BellIcon, 
  UserCircleIcon, 
  ChevronDownIcon,
  ArrowRightOnRectangleIcon,
  UserIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';

const Header = ({ onMenuToggle }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const menuRef = useRef(null);
  const notifRef = useRef(null);

  // Fermeture des menus au clic exterieur
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Simuler des notifications (à remplacer par un vrai service plus tard)
  useEffect(() => {
    // Exemple de notifications
    const demoNotifications = [
      { id: 1, title: 'Maintenance prévue', message: 'Machine #123 nécessite une révision', type: 'warning', read: false, date: new Date() },
    ];
    setNotifications(demoNotifications);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const toggleSidebar = () => {
    if (onMenuToggle) {
      onMenuToggle();
    } else {
      window.dispatchEvent(new CustomEvent('toggle-sidebar'));
    }
  };

  const getInitials = () => {
    const prenom = user?.prenom || '';
    const nom = user?.nom || '';
    return `${prenom.charAt(0)}${nom.charAt(0)}`.toUpperCase() || 'U';
  };

  const getRoleBadge = () => {
    const role = user?.roles?.[0] || user?.role?.nom || 'USER';
    const roleUpper = String(role).toUpperCase();
    const colors = {
      'ADMIN': 'bg-purple-100 text-purple-800',
      'DG': 'bg-blue-100 text-blue-800',
      'COMPTABLE': 'bg-green-100 text-green-800',
      'TECHNICIEN': 'bg-orange-100 text-orange-800',
      'CAISSE': 'bg-cyan-100 text-cyan-800',
    };
    return colors[roleUpper] || 'bg-gray-100 text-gray-800';
  };

  const getRoleLabel = () => {
    const role = user?.roles?.[0] || user?.role?.nom || 'USER';
    const roleUpper = String(role).toUpperCase();
    const labels = {
      'ADMIN': 'Administrateur',
      'DG': 'Directeur Général',
      'COMPTABLE': 'Comptable',
      'TECHNICIEN': 'Technicien',
      'CAISSE': 'Caisse',
    };
    return labels[roleUpper] || roleUpper;
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAsRead = (id) => {
    setNotifications(prev => prev.map(n => 
      n.id === id ? { ...n, read: true } : n
    ));
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  return (
    <header className="fixed top-0 left-0 right-0 bg-white border-b border-gray-200 z-30">
      <div className="flex items-center justify-between px-4 md:px-6 h-16">
        {/* Logo et menu mobile */}
        <div className="flex items-center gap-3">
          <button
            onClick={toggleSidebar}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="Menu"
          >
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/dashboard')}>
            <span className="text-2xl">🏢</span>
            <div className="hidden md:block">
              <h1 className="text-lg font-semibold text-gray-900">OKAPI Immobilisations</h1>
              <p className="text-xs text-gray-500 -mt-0.5">Gestion & Amortissements</p>
            </div>
          </div>
        </div>

        {/* Actions droite */}
        <div className="flex items-center gap-2 md:gap-4">
          {/* Notifications */}
          <div ref={notifRef} className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
              aria-label="Notifications"
            >
              <BellIcon className="w-5 h-5 text-gray-600" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse"></span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-dropdown border border-gray-100 overflow-hidden z-20">
                <div className="flex justify-between items-center px-4 py-3 border-b border-gray-100 bg-gray-50">
                  <h4 className="font-semibold text-gray-900">Notifications</h4>
                  {unreadCount > 0 && (
                    <button 
                      onClick={markAllAsRead}
                      className="text-xs text-primary-500 hover:text-primary-600"
                    >
                      Tout marquer lu
                    </button>
                  )}
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <BellIcon className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">Aucune notification</p>
                    </div>
                  ) : (
                    notifications.map(notif => (
                      <div 
                        key={notif.id} 
                        className={`px-4 py-3 border-b border-gray-50 cursor-pointer hover:bg-gray-50 transition-colors ${!notif.read ? 'bg-blue-50/30' : ''}`}
                        onClick={() => markAsRead(notif.id)}
                      >
                        <p className="text-sm font-medium text-gray-800">{notif.title}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{notif.message}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          {notif.date?.toLocaleTimeString?.('fr-FR') || 'À l\'instant'}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Menu utilisateur */}
          <div ref={menuRef} className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 md:gap-3 p-1.5 md:p-2 rounded-lg hover:bg-gray-100 transition-colors"
              aria-label="Menu utilisateur"
            >
              <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-primary-600 rounded-full flex items-center justify-center text-white font-medium text-sm shadow-sm">
                {getInitials()}
              </div>
              <div className="hidden lg:block text-left">
                <p className="text-sm font-medium text-gray-900">
                  {user?.prenom} {user?.nom}
                </p>
                <span className={`text-xs px-2 py-0.5 rounded-full ${getRoleBadge()}`}>
                  {getRoleLabel()}
                </span>
              </div>
              <ChevronDownIcon className="w-4 h-4 text-gray-500 hidden sm:block" />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-dropdown border border-gray-100 overflow-hidden z-20">
                <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
                  <p className="text-sm font-medium text-gray-900">{user?.prenom} {user?.nom}</p>
                  <p className="text-xs text-gray-500">{user?.email}</p>
                  <span className={`text-xs mt-1 inline-block px-2 py-0.5 rounded-full ${getRoleBadge()}`}>
                    {getRoleLabel()}
                  </span>
                </div>
                <div className="py-2">
                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      navigate('/profil');
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                  >
                    <UserIcon className="w-4 h-4 text-gray-400" />
                    Mon profil
                  </button>
                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      navigate('/parametres');
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                  >
                    <Cog6ToothIcon className="w-4 h-4 text-gray-400" />
                    Paramètres
                  </button>
                  <hr className="my-1 border-gray-100" />
                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      handleLogout();
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-3 transition-colors"
                  >
                    <ArrowRightOnRectangleIcon className="w-4 h-4" />
                    Déconnexion
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;