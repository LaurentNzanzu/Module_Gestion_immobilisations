// frontend/src/components/layout/Header.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { notificationsService } from '../services/notifications';
import {
  BellIcon,
  ChevronDownIcon,
  ArrowRightOnRectangleIcon,
  UserIcon,
  Cog6ToothIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';

const Header = ({ onMenuToggle }) => {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  
  const menuRef = useRef(null);
  const notifRef = useRef(null);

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

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const count = await notificationsService.getUnreadCount();
      setUnreadCount(count);
      
      if (showNotifications || count > notifications.length) {
        setLoadingNotifs(true);
        const data = await notificationsService.getAll();
        setNotifications(data.slice(0, 5));
        setLoadingNotifs(false);
      }
    } catch (err) {
      console.error("Erreur chargement notifications:", err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [user, showNotifications]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const toggleSidebar = () => {
    if (onMenuToggle) onMenuToggle();
    else window.dispatchEvent(new CustomEvent('toggle-sidebar'));
  };

  const handleMarkAsRead = async (id, lien_action) => {
    try {
      await notificationsService.markAsRead(id);
      setNotifications(prev => prev.map(n => n.id_notification === id ? { ...n, est_lu: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
      
      if (lien_action) {
        setShowNotifications(false);
        navigate(lien_action);
      }
    } catch (err) {
      console.error("Erreur mark as read:", err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationsService.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, est_lu: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error("Erreur mark all read:", err);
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
      'MAGASINIER': 'bg-teal-100 text-teal-800'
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
      'MAGASINIER': 'Magasinier'
    };
    return labels[roleUpper] || roleUpper;
  };

  const formatTime = (dateString) => {
    if (!dateString) return "À l'instant";
    const date = new Date(dateString);
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <header className="fixed top-0 left-0 right-0 bg-white border-b border-gray-200 z-30 h-16">
      <div className="flex items-center justify-between px-4 md:px-6 h-full">
        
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
              aria-label={t('header.notifications')}
            >
              <BellIcon className="w-6 h-6 text-gray-600" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white animate-pulse">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 md:w-96 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50 origin-top-right transition-all">
                <div className="flex justify-between items-center px-4 py-3 border-b border-gray-100 bg-gray-50">
                  <h4 className="font-semibold text-gray-900">{t('header.notifications')}</h4>
                  {unreadCount > 0 && (
                    <button 
                      onClick={handleMarkAllAsRead}
                      className="text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
                    >
                      <CheckCircleIcon className="w-3 h-3" /> {t('header.markAllRead')}
                    </button>
                  )}
                </div>
                
                <div className="max-h-96 overflow-y-auto bg-white">
                  {loadingNotifs ? (
                    <div className="p-6 text-center text-gray-400 text-sm">{t('common.loading')}</div>
                  ) : notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <BellIcon className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">{t('header.noNotifications')}</p>
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div 
                        key={notif.id_notification} 
                        onClick={() => handleMarkAsRead(notif.id_notification, notif.lien_action)}
                        className={`px-4 py-3 border-b border-gray-50 cursor-pointer hover:bg-blue-50 transition-colors relative group ${!notif.est_lu ? 'bg-blue-50/30' : ''}`}
                      >
                        {!notif.est_lu && <span className="absolute left-1 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-blue-500 rounded-full"></span>}
                        
                        <div className={`pl-2 ${!notif.est_lu ? '' : 'opacity-80'}`}>
                          <p className="text-sm font-medium text-gray-800 line-clamp-1">{notif.titre}</p>
                          <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{notif.contenu}</p>
                          <p className="text-[10px] text-gray-400 mt-1 text-right">{formatTime(notif.date_creation)}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                
                <div className="p-2 text-center border-t bg-gray-50 hover:bg-gray-100 cursor-pointer transition" onClick={() => navigate('/notifications')}>
                  <span className="text-xs text-blue-600 font-medium">{t('header.viewAll')} →</span>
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
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${getRoleBadge()}`}>
                  {getRoleLabel()}
                </span>
              </div>
              <ChevronDownIcon className="w-4 h-4 text-gray-500 hidden sm:block" />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-dropdown border border-gray-100 overflow-hidden z-20">
                <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
                  <p className="text-sm font-medium text-gray-900">{user?.prenom} {user?.nom}</p>
                  <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                  <span className={`text-[10px] mt-1 inline-block px-2 py-0.5 rounded-full ${getRoleBadge()}`}>
                    {getRoleLabel()}
                  </span>
                </div>
                <div className="py-2">
                  <button
                    onClick={() => { setShowUserMenu(false); navigate('/profil'); }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                  >
                    <UserIcon className="w-4 h-4 text-gray-400" />
                    {t('header.profile')}
                  </button>
                  <button
                    onClick={() => { setShowUserMenu(false); navigate('/parametres'); }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                  >
                    <Cog6ToothIcon className="w-4 h-4 text-gray-400" />
                    {t('header.settings')}
                  </button>
                  <hr className="my-1 border-gray-100" />
                  <button
                    onClick={() => { setShowUserMenu(false); handleLogout(); }}
                    className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-3 transition-colors"
                  >
                    <ArrowRightOnRectangleIcon className="w-4 h-4" />
                    {t('header.logout')}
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