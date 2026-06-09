// frontend/src/utils/permissions.js

/**
 * Vérifie si l'utilisateur peut créer un mouvement
 * @param {Object} user - L'utilisateur connecté
 * @returns {boolean}
 */
export const canCreateAnyMouvement = (user) => {
    const role = user?.roles?.[0]?.toUpperCase() || user?.role?.nom?.toUpperCase() || '';
    return role === 'COMPTABLE' || role === 'TECHNICIEN' || role === 'ADMIN' || role === 'DG';
};

/**
 * Vérifie si l'utilisateur peut calculer l'amortissement
 * @param {Object} user - L'utilisateur connecté
 * @returns {boolean}
 */
export const canCalculateAmortissement = (user) => {
    const role = user?.roles?.[0]?.toUpperCase() || user?.role?.nom?.toUpperCase() || '';
    return role === 'COMPTABLE' || role === 'ADMIN' || role === 'DG';
};