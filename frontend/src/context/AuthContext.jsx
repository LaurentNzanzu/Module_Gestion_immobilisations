// frontend/src/context/AuthContext.jsx
import React, { createContext, useState, useContext, useEffect } from 'react';
import authService from '../services/auth';

const AuthContext = createContext(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

const normalizeRoles = (userData) => {
    if (!userData) return [];
    let roles = [];
    
    if (Array.isArray(userData.roles)) {
        roles = userData.roles;
    } else if (typeof userData.roles === 'string') {
        roles = [userData.roles];
    } else if (userData.role && typeof userData.role === 'object' && userData.role.nom) {
        roles = [userData.role.nom];
    } else if (typeof userData.role === 'string') {
        roles = [userData.role];
    } else if (userData.role_nom) {
        roles = [userData.role_nom];
    }
    
    return roles.map(r => String(r).trim().toUpperCase());
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [authenticated, setAuthenticated] = useState(false);

    useEffect(() => {
        checkAuth();
    }, []);

    const checkAuth = async () => {
        const token = localStorage.getItem('access_token');
        if (token) {
            try {
                const result = await authService.getCurrentUser();
                if (result.success && result.data) {
                    const userData = {
                        ...result.data,
                        roles: normalizeRoles(result.data)
                    };
                    setUser(userData);
                    setAuthenticated(true);
                    localStorage.setItem('user', JSON.stringify(userData));
                } else {
                    handleLogout();
                }
            } catch (error) {
                console.error('Erreur vérification auth:', error);
                handleLogout();
            }
        }
        setLoading(false);
    };

    const login = async (email, mot_de_passe) => {
        const result = await authService.login(email, mot_de_passe);
        if (result.success && result.data && result.data.user) {
            const userData = {
                ...result.data.user,
                roles: normalizeRoles(result.data.user)
            };
            localStorage.clear();
            localStorage.setItem('access_token', result.data.token.access_token);
            localStorage.setItem('refresh_token', result.data.token.refresh_token);
            localStorage.setItem('user', JSON.stringify(userData));
            
            setUser(userData);
            setAuthenticated(true);
            return { success: true, user: userData };
        }
        return result;
    };

    const handleLogout = async () => {
        await authService.logout();
        setUser(null);
        setAuthenticated(false);
        localStorage.clear();
    };

    // ✅ AJOUTER CETTE FONCTION - Met à jour l'utilisateur courant
    const updateUser = async () => {
        try {
            const result = await authService.getCurrentUser();
            if (result.success && result.data) {
                const userData = {
                    ...result.data,
                    roles: normalizeRoles(result.data)
                };
                setUser(userData);
                localStorage.setItem('user', JSON.stringify(userData));
                return userData;
            }
            return null;
        } catch (err) {
            console.error('Erreur mise à jour utilisateur:', err);
            throw err;
        }
    };

    const hasRole = (role) => {
        if (!user || !user.roles || !Array.isArray(user.roles)) return false;
        const normalizedRole = String(role).trim().toUpperCase();
        return user.roles.some(r => String(r).trim().toUpperCase() === normalizedRole);
    };

    const hasAnyRole = (roles) => {
        if (!user || !user.roles || !Array.isArray(user.roles)) return false;
        if (!Array.isArray(roles)) roles = [roles];
        const normalizedRoles = roles.map(r => String(r).trim().toUpperCase());
        return normalizedRoles.some(role => hasRole(role));
    };

    const hasPermission = (permission) => {
        if (!user) return false;
        
        // ADMIN et DG ont TOUS les droits
        if (hasRole('ADMIN') || hasRole('DG')) return true;

        const permissions = {
            // === BIENS ===
            'view_bien': hasAnyRole(['TECHNICIEN', 'COMPTABLE', 'CAISSE']),
            'create_bien': hasAnyRole(['ADMIN', 'DG']),
            'edit_bien': hasAnyRole(['ADMIN', 'DG', 'COMPTABLE']),
            'delete_bien': hasAnyRole(['ADMIN', 'DG']),

            // === COMPOSANTS ===
            'view_composant': hasAnyRole(['TECHNICIEN', 'COMPTABLE']),
            'create_composant': hasAnyRole(['ADMIN', 'DG', 'COMPTABLE']),
            'edit_composant': hasAnyRole(['ADMIN', 'DG', 'COMPTABLE']),
            'delete_composant': hasAnyRole(['ADMIN', 'DG']),

            // === PIECES (Stock) ===
            'view_piece': hasAnyRole(['TECHNICIEN', 'COMPTABLE', 'ADMIN', 'MAGASINIER']),
            'create_piece': hasAnyRole(['ADMIN', 'DG', 'COMPTABLE', 'MAGASINIER']),
            'edit_piece': hasAnyRole(['ADMIN', 'DG', 'COMPTABLE', 'MAGASINIER']),
            'delete_piece': hasAnyRole(['ADMIN', 'DG']),

            // === PANNES ===
            'view_panne': hasAnyRole(['TECHNICIEN', 'COMPTABLE', 'ADMIN', 'DG']),
            'create_panne': hasAnyRole(['TECHNICIEN']),
            'update_panne': hasAnyRole(['TECHNICIEN']),
            'delete_panne': hasAnyRole(['ADMIN', 'DG']),

            // === MAINTENANCES ===
            'view_maintenance': hasAnyRole(['TECHNICIEN', 'COMPTABLE', 'ADMIN', 'DG']),
            'create_maintenance': hasAnyRole(['TECHNICIEN']),
            'update_maintenance': hasAnyRole(['TECHNICIEN']),
            'start_maintenance': hasAnyRole(['TECHNICIEN']),
            'complete_maintenance': hasAnyRole(['TECHNICIEN']),

            // === BESOINS ===
            'view_besoin': hasAnyRole(['TECHNICIEN', 'COMPTABLE', 'ADMIN', 'DG']),
            'create_besoin': hasAnyRole(['TECHNICIEN']),
            'validate_besoin': hasAnyRole(['DG', 'COMPTABLE', 'CAISSE']),

            // === PHASE 6: VALIDATIONS ===
            'view_validation': hasAnyRole(['DG', 'COMPTABLE', 'CAISSE', 'ADMIN']),
            'validate_workflow': hasAnyRole(['DG', 'COMPTABLE', 'CAISSE']),

            // === PHASE 7: AMORTISSEMENTS ===
            'view_amortissement': hasAnyRole(['COMPTABLE', 'ADMIN', 'DG']),
            'create_amortissement': hasAnyRole(['COMPTABLE', 'ADMIN', 'DG']),
            'edit_amortissement': hasAnyRole(['COMPTABLE', 'ADMIN', 'DG']),
            'delete_amortissement': hasAnyRole(['ADMIN', 'DG']),
            'write_ecriture_comptable': hasAnyRole(['COMPTABLE', 'ADMIN']),

            // === PHASE 8: MOUVEMENTS DES BIENS ===
            'view_mouvement': hasAnyRole(['TECHNICIEN', 'COMPTABLE', 'ADMIN', 'DG']),
            'view_all_mouvements': hasAnyRole(['COMPTABLE', 'ADMIN', 'DG']),
            'create_mouvement_transfert': hasAnyRole(['TECHNICIEN', 'ADMIN', 'DG']),
            'create_mouvement_affectation': hasAnyRole(['TECHNICIEN', 'ADMIN', 'DG']),
            'create_mouvement_retour': hasAnyRole(['TECHNICIEN', 'ADMIN', 'DG']),
            'create_mouvement_cession': hasAnyRole(['COMPTABLE', 'ADMIN', 'DG']),
            'create_mouvement_sortie': hasAnyRole(['COMPTABLE', 'ADMIN', 'DG']),
            'edit_mouvement': hasAnyRole(['ADMIN', 'DG']),
            'delete_mouvement': hasAnyRole(['ADMIN', 'DG']),

            // === SYSTEME ===
            'view_users': hasAnyRole(['ADMIN', 'DG']),
            'manage_roles': hasAnyRole(['ADMIN']),
        };

        return permissions[permission] || false;
    };

    // Helper spécifique pour vérifier si l'utilisateur peut créer un type de mouvement
    const canCreateMouvementType = (typeMouvement) => {
        const typeMap = {
            'TRANSFERT': 'create_mouvement_transfert',
            'AFFECTATION': 'create_mouvement_affectation',
            'RETOUR': 'create_mouvement_retour',
            'CESSION': 'create_mouvement_cession',
            'SORTIE': 'create_mouvement_sortie'
        };
        const permission = typeMap[typeMouvement?.toUpperCase()];
        return permission ? hasPermission(permission) : false;
    };

    const value = {
        user,
        authenticated,
        loading,
        login,
        logout: handleLogout,
        updateUser, 
        hasRole,
        hasAnyRole,
        hasPermission,
        canCreateMouvementType,
        checkAuth
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;