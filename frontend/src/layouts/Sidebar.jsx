// frontend/src/components/layout/Sidebar.jsx
import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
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
    ChevronRightIcon,
    QrCodeIcon,
} from '@heroicons/react/24/outline';

const Sidebar = () => {
    const { user } = useAuth();
    const { t } = useLanguage();
    const location = useLocation();
    const [isOpen, setIsOpen] = useState(window.innerWidth >= 1024);
    const [openMenus, setOpenMenus] = useState({});

    useEffect(() => {
        const handleResize = () => {
            setIsOpen(window.innerWidth >= 1024);
        };
        const handleToggle = () => setIsOpen(prev => !prev);
        window.addEventListener('resize', handleResize);
        window.addEventListener('toggle-sidebar', handleToggle);
        return () => {
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('toggle-sidebar', handleToggle);
        };
    }, []);

    const hasRole = (roles) => {
        if (!roles || roles.length === 0) return true;
        if (!user?.roles) return false;
        const userRoles = user.roles.map(r => r.toUpperCase());
        return roles.some(role => userRoles.includes(role.toUpperCase()));
    };

    const menuItems = [
        { title: t('nav.dashboard'), path: '/dashboard', icon: HomeIcon, roles: ['ADMIN', 'DG', 'COMPTABLE', 'TECHNICIEN', 'CAISSE'] },
        { title: t('nav.scan'), path: '/scan', icon: QrCodeIcon, roles: ['ADMIN', 'DG', 'COMPTABLE', 'TECHNICIEN', 'CAISSE', 'MAGASINIER'] },
        { title: t('nav.users'), path: '/utilisateurs', icon: UserGroupIcon, roles: ['ADMIN'] },
        {
            title: t('nav.assets'),
            icon: TagIcon,
            roles: ['ADMIN', 'DG', 'COMPTABLE', 'TECHNICIEN'],
            children: [
                { title: t('nav.allAssets'), path: '/biens' },
                { title: t('nav.addAsset'), path: '/biens/nouveau', roles: ['COMPTABLE'] },
                { title: t('nav.piecesManagement'), path: '/pieces', roles: ['COMPTABLE'] },
            ]
        },
        {
            title: t('nav.breakdowns'),
            icon: ExclamationTriangleIcon,
            roles: ['ADMIN', 'TECHNICIEN', 'DG'],
            children: [
                { title: t('nav.declareBreakdown'), path: '/pannes/declarer', roles: ['TECHNICIEN'] },
                { title: t('nav.myInterventions'), path: '/pannes/mes-pannes', roles: ['TECHNICIEN'] },
                { title: t('nav.allBreakdowns'), path: '/pannes', roles: ['ADMIN', 'DG', 'TECHNICIEN'] },
            ]
        },
        {
            title: t('nav.piecesManagement'),
            icon: TagIcon,
            roles: ['ADMIN', 'DG', 'COMPTABLE', 'MAGASINIER'],
            children: [
                { title: t('nav.addPieces'), path: '/pieces', roles: ['COMPTABLE', 'MAGASINIER'] },
                { title: t('nav.catalogue'), path: '/pieces/catalogue', roles: ['COMPTABLE', 'MAGASINIER'] },
                { title: t('nav.stockMovements'), path: '/pieces/stock', roles: ['MAGASINIER'] },
            ]
        },
        {
            title: t('nav.maintenances'),
            icon: WrenchScrewdriverIcon,
            roles: ['ADMIN', 'TECHNICIEN'],
            children: [
                { title: t('nav.planning'), path: '/maintenances/planning', roles: ['TECHNICIEN'] },
                { title: t('nav.myMaintenances'), path: '/maintenances/mes-maintenances', roles: ['TECHNICIEN'] },
                { title: t('nav.upcoming'), path: '/maintenances/a-venir', roles: ['TECHNICIEN'] },
                { title: t('nav.late'), path: '/maintenances/en-retard', roles: ['TECHNICIEN'] },
            ]
        },
        {
            title: t('nav.validations'),
            icon: CheckCircleIcon,
            roles: ['ADMIN', 'DG', 'COMPTABLE', 'CAISSE'],
            children: [
                { title: t('nav.pending'), path: '/validations', roles: ['DG', 'COMPTABLE', 'CAISSE'] },
                { title: t('nav.history'), path: '/validations/historique', roles: ['ADMIN', 'DG', 'COMPTABLE'] },
            ]
        },
        {
            title: t('nav.amortizations'),
            icon: ChartBarIcon,
            roles: ['ADMIN', 'COMPTABLE'],
            children: [
                { title: t('nav.history'), path: '/amortissements', roles: ['ADMIN', 'COMPTABLE'] },
                { title: t('nav.calculator'), path: '/amortissements/nouveau', roles: ['COMPTABLE'] },
                { title: t('nav.entries'), path: '/amortissements/ecritures', roles: ['COMPTABLE'] },
                { title: t('nav.rules'), path: '/amortissements/regles', roles: ['COMPTABLE'] },
            ]
        },
        {
            title: t('nav.reports'),
            icon: DocumentTextIcon,
            roles: ['ADMIN', 'DG', 'COMPTABLE'],
            children: [
                { title: t('nav.financial'), path: '/rapports/financiers', roles: ['ADMIN', 'DG', 'COMPTABLE'] },
                { title: t('nav.technical'), path: '/rapports/techniques', roles: ['ADMIN', 'DG', 'COMPTABLE', 'TECHNICIEN'] },
                { title: t('nav.history'), path: '/rapports/amortissements', roles: ['ADMIN', 'COMPTABLE'] },
            ]
        },
        {
            title: t('nav.ia'),
            icon: () => <span className="text-lg">🤖</span>,
            roles: ['ADMIN', 'DG', 'COMPTABLE'],
            children: [
                { title: t('nav.iaHelp'), path: '/ia/aide-decision', roles: ['ADMIN', 'DG', 'COMPTABLE'] },
                { title: t('nav.iaAnalysis'), path: '/ia/analyse-parc', roles: ['ADMIN', 'DG'] },
                { title: t('nav.iaAssistant'), path: '/ia/assistant', roles: ['ADMIN', 'DG', 'COMPTABLE', 'MAGASINIER'] },
                { title: t('nav.iaPredictions'), path: '/ia/predictions', roles: ['ADMIN', 'DG', 'COMPTABLE'] },
                { title: t('nav.scan'), path: '/ia/scan-piece', roles: ['TECHNICIEN'] },
            ]
        },
        { title: t('nav.audit'), path: '/audit/journal-audit', icon: EyeIcon, roles: ['ADMIN', 'DG'] },
        { title: t('nav.settings'), path: '/parametres', icon: Cog6ToothIcon, roles: ['ADMIN'] },
    ];

    const toggleMenu = (index) => {
        setOpenMenus(prev => ({ ...prev, [index]: !prev[index] }));
    };

    const filteredItems = menuItems.filter(item => hasRole(item.roles));

    if (!isOpen) {
        return (
            <aside className="fixed left-0 top-16 bottom-0 w-16 bg-white border-r border-gray-200 z-20">
                <nav className="py-4">
                    {filteredItems.map((item, idx) => (
                        item.path ? (
                            <NavLink
                                key={idx}
                                to={item.path}
                                className={({ isActive }) => `flex justify-center p-3 mx-2 rounded-lg transition-colors ${isActive ? 'bg-primary-50 text-primary-600' : 'text-gray-600 hover:bg-gray-100'}`}
                                title={item.title}
                            >
                                <item.icon className="w-5 h-5" />
                            </NavLink>
                        ) : (
                            item.children && (
                                <div key={idx} className="relative group">
                                    <div className="flex justify-center p-3 mx-2 rounded-lg text-gray-600 cursor-pointer">
                                        <item.icon className="w-5 h-5" />
                                    </div>
                                    <div className="absolute left-full top-0 ml-2 bg-white shadow-lg rounded-lg py-2 min-w-40 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-30">
                                        {item.children.filter(child => hasRole(child.roles)).map((child, cidx) => (
                                            <NavLink
                                                key={cidx}
                                                to={child.path}
                                                className={({ isActive }) => `block px-4 py-2 text-sm ${isActive ? 'bg-primary-50 text-primary-600' : 'text-gray-700 hover:bg-gray-50'}`}
                                            >
                                                {child.title}
                                            </NavLink>
                                        ))}
                                    </div>
                                </div>
                            )
                        )
                    ))}
                </nav>
            </aside>
        );
    }

    return (
        <>
            {window.innerWidth < 1024 && isOpen && (
                <div className="fixed inset-0 bg-black/50 z-20" onClick={() => setIsOpen(false)} />
            )}
            <aside className={`fixed left-0 top-16 bottom-0 w-64 bg-white border-r border-gray-200 overflow-y-auto z-20 transition-transform duration-300 ${!isOpen && window.innerWidth < 1024 ? '-translate-x-full' : 'translate-x-0'}`}>
                <nav className="py-4">
                    {filteredItems.map((item, idx) => {
                        if (item.children) {
                            const isOpenMenu = openMenus[idx];
                            return (
                                <div key={idx} className="mb-1">
                                    <button
                                        onClick={() => toggleMenu(idx)}
                                        className="w-full flex items-center justify-between px-4 py-2.5 text-gray-700 hover:bg-gray-50 transition-colors"
                                    >
                                        <div className="flex items-center gap-3">
                                            <item.icon className="w-5 h-5" />
                                            <span className="text-sm font-medium">{item.title}</span>
                                        </div>
                                        <ChevronRightIcon className={`w-4 h-4 transition-transform ${isOpenMenu ? 'rotate-90' : ''}`} />
                                    </button>
                                    {isOpenMenu && (
                                        <div className="ml-9 mt-1 space-y-1">
                                            {item.children.filter(child => hasRole(child.roles)).map((child, cidx) => (
                                                <NavLink
                                                    key={cidx}
                                                    to={child.path}
                                                    className={({ isActive }) => `block px-4 py-2 text-sm rounded-lg transition-colors ${isActive ? 'bg-primary-50 text-primary-600' : 'text-gray-600 hover:bg-gray-50'}`}
                                                >
                                                    {child.title}
                                                </NavLink>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        }
                        return (
                            <NavLink
                                key={idx}
                                to={item.path}
                                className={({ isActive }) => `flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg transition-colors ${isActive ? 'bg-primary-50 text-primary-600' : 'text-gray-700 hover:bg-gray-50'}`}
                            >
                                <item.icon className="w-5 h-5" />
                                <span className="text-sm font-medium">{item.title}</span>
                            </NavLink>
                        );
                    })}
                </nav>
            </aside>
        </>
    );
};

export default Sidebar;