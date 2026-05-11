// frontend/src/services/biens.js
import api from './api';

const BIENS_ENDPOINT = '/biens';

export const biensService = {
  /**
   * Récupère la liste des biens avec filtres et pagination
   */
  getAll: async (params = {}) => {
    try {
      const { page = 1, limit = 10, type_bien, etat, search } = params;
      const queryParams = new URLSearchParams({
        skip: (page - 1) * limit,
        limit,
        ...(type_bien && { type_bien }),
        ...(etat && { etat }),
        ...(search && { search })
      });
      
      const response = await api.get(`${BIENS_ENDPOINT}?${queryParams}`);
      
      // Logging pour déboguer la structure de réponse
      console.log('✅ Response biens.getAll:', {
        total: response.data?.total,
        count: response.data?.biens?.length,
        firstItem: response.data?.biens?.[0]
      });
      
      return response.data;
    } catch (error) {
      console.error('❌ Erreur biens.getAll:', error);
      throw error;
    }
  },

  /**
   * Récupère un bien par son ID avec logging détaillé
   */
  getById: async (id) => {
    try {
      const response = await api.get(`${BIENS_ENDPOINT}/${id}`);
      
      // Logging pour vérifier la structure du bien retourné
      console.log('✅ Response biens.getById:', {
        id: response.data?.id_bien,
        type: response.data?.type_bien,
        marque: response.data?.marque,
        modele: response.data?.modele,
        // Champs spécifiques véhicules
        immatriculation: response.data?.immatriculation,
        type_vehicule: response.data?.type_vehicule,
        // Champs spécifiques machines
        fabricant: response.data?.fabricant,
        puissance: response.data?.puissance,
        // Champs spécifiques ordinateurs
        processeur: response.data?.processeur,
        ram: response.data?.ram
      });
      
      return response.data;
    } catch (error) {
      console.error(`❌ Erreur biens.getById(${id}):`, error);
      throw error;
    }
  },

  /**
   * Crée un nouveau bien
   */
  create: async (bienData) => {
    try {
      const response = await api.post(BIENS_ENDPOINT, bienData);
      return response.data;
    } catch (error) {
      console.error('❌ Erreur biens.create:', error);
      throw error;
    }
  },

  /**
   * Met à jour un bien
   */
  update: async (id, bienData) => {
    try {
      const response = await api.put(`${BIENS_ENDPOINT}/${id}`, bienData);
      return response.data;
    } catch (error) {
      console.error(`❌ Erreur biens.update(${id}):`, error);
      throw error;
    }
  },

  /**
   * Supprime un bien
   */
  delete: async (id) => {
    try {
      await api.delete(`${BIENS_ENDPOINT}/${id}`);
    } catch (error) {
      console.error(`❌ Erreur biens.delete(${id}):`, error);
      throw error;
    }
  },

  /**
   * Génère le QR code d'un bien
   */
  generateQRCode: async (id) => {
    try {
      const response = await api.get(`${BIENS_ENDPOINT}/${id}/qr-code`, {
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      console.error(`❌ Erreur biens.generateQRCode(${id}):`, error);
      throw error;
    }
  },

  /**
   * Change l'état d'un bien
   */
  updateEtat: async (id, nouvelEtat) => {
    try {
      const response = await api.patch(`${BIENS_ENDPOINT}/${id}/etat`, null, {
        params: { nouvel_etat: nouvelEtat }
      });
      return response.data;
    } catch (error) {
      console.error(`❌ Erreur biens.updateEtat(${id}):`, error);
      throw error;
    }
  },

  /**
   * Récupère les statistiques des biens
   */
  getStatistics: async () => {
    try {
      const response = await api.get(`${BIENS_ENDPOINT}/statistics/summary`);
      return response.data;
    } catch (error) {
      console.error('❌ Erreur biens.getStatistics:', error);
      throw error;
    }
  }
};

export default biensService;