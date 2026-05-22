import React, { useState, useEffect, useRef } from 'react';
import { notificationsService } from '../../services/notifications';
import { useNavigate } from 'react-router-dom';

const NotificationBell = () => {
    const [unreadCount, setUnreadCount] = useState(0);
    const [isOpen, setIsOpen] = useState(false);
    const [recentNotifs, setRecentNotifs] = useState([]);
    const navigate = useNavigate();
    const ref = useRef(null);

    const fetchData = async () => {
        try {
            const count = await notificationsService.getUnreadCount();
            setUnreadCount(count);
            if (count > 0) {
                const all = await notificationsService.getAll();
                setRecentNotifs(all.filter(n => !n.est_lu).slice(0, 5));
            }
        } catch (err) { console.error("Erreur chargement notifications", err); }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 30000); // Polling 30s
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const handleClickOutside = (e) => { if (ref.current && !ref.current.contains(e.target)) setIsOpen(false); };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleNotifClick = async (notif) => {
        if (!notif.est_lu) await notificationsService.markAsRead(notif.id_notification);
        setIsOpen(false);
        if (notif.lien_action) navigate(notif.lien_action);
    };

    return (
        <div className="relative" ref={ref}>
            <button onClick={() => setIsOpen(!isOpen)} className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-full transition">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path></svg>
                {unreadCount > 0 && <span className="absolute top-0 right-0 bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center animate-pulse">{unreadCount}</span>}
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-2xl border border-gray-100 z-50 overflow-hidden">
                    <div className="p-3 bg-gray-50 flex justify-between items-center border-b">
                        <span className="font-semibold text-sm text-gray-700">Notifications</span>
                        {unreadCount > 0 && <button onClick={notificationsService.markAllAsRead} className="text-xs text-blue-600 hover:underline font-medium">Tout marquer lu</button>}
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                        {recentNotifs.length === 0 ? (
                            <p className="p-6 text-center text-gray-400 text-sm">Aucune notification</p>
                        ) : recentNotifs.map(n => (
                            <div key={n.id_notification} onClick={() => handleNotifClick(n)} 
                                 className="p-3 border-b border-gray-50 cursor-pointer hover:bg-blue-50 transition">
                                <div className="flex justify-between items-start">
                                    <p className="text-sm font-medium text-gray-800">{n.titre}</p>
                                    {!n.est_lu && <span className="h-2 w-2 bg-blue-500 rounded-full mt-1.5 shrink-0"></span>}
                                </div>
                                <p className="text-xs text-gray-500 mt-1 line-clamp-2">{n.contenu}</p>
                                <p className="text-xs text-gray-400 mt-1">{new Date(n.date_creation).toLocaleTimeString('fr-FR', {hour: '2-digit', minute:'2-digit'})}</p>
                            </div>
                        ))}
                    </div>
                    <div className="p-2 text-center border-t bg-gray-50">
                        <button onClick={() => { setIsOpen(false); navigate('/notifications'); }} className="text-xs text-blue-600 hover:text-blue-800 font-medium">Voir tout l'historique →</button>
                    </div>
                </div>
            )}
        </div>
    );
};
export default NotificationBell;