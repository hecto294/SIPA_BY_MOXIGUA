// src/core/services/certificadoService.js
import { apiClient } from '../api/client';
import { API_ENDPOINTS } from '../api/endpoints';

export const certificadoService = {
  // ============ CRUD BÁSICO ============

  // Obtener todos los certificados
  getCertificados: async (params = {}) => {
    const response = await apiClient.get(API_ENDPOINTS.CERTIFICADOS.GET_ALL, { params });
    return response;
  },

  // Obtener certificado por ID
  getCertificadoById: async (id) => {
    const response = await apiClient.get(API_ENDPOINTS.CERTIFICADOS.GET_BY_ID(id));
    return response;
  },

  // Crear certificado
  createCertificado: async (certificadoData) => {
    const response = await apiClient.post(API_ENDPOINTS.CERTIFICADOS.CREATE, certificadoData);
    return response;
  },

  // Actualizar certificado
  updateCertificado: async (id, certificadoData) => {
    const response = await apiClient.put(API_ENDPOINTS.CERTIFICADOS.UPDATE(id), certificadoData);
    return response;
  },

  // Eliminar certificado
  deleteCertificado: async (id) => {
    const response = await apiClient.delete(API_ENDPOINTS.CERTIFICADOS.DELETE(id));
    return response;
  },

  // ============ FILTROS ============

  // Obtener certificados por aprendiz
  getCertificadosByAprendiz: async (aprendizId) => {
    const response = await apiClient.get(API_ENDPOINTS.CERTIFICADOS.GET_BY_APRENDIZ(aprendizId));
    return response;
  },

  // Obtener certificados por ficha
  getCertificadosByFicha: async (fichaId) => {
    const response = await apiClient.get(API_ENDPOINTS.CERTIFICADOS.GET_BY_FICHA(fichaId));
    return response;
  },

  // ============ GENERACIÓN ============

  // Generar certificado individual
  generateCertificado: async (data) => {
    const response = await apiClient.post(API_ENDPOINTS.CERTIFICADOS.GENERATE, data);
    return response;
  },

  // Generar certificados masivos
  generateCertificadosMasivos: async (data) => {
    const response = await apiClient.post(API_ENDPOINTS.CERTIFICADOS.GENERATE_MASIVO, data);
    return response;
  },

  // ============ CARGA MASIVA ============

  // Carga masiva de certificados
  bulkCreateCertificados: async (certificadosData) => {
    const response = await apiClient.post(API_ENDPOINTS.CERTIFICADOS.BULK_CREATE, { certificados: certificadosData });
    return response;
  },

  // ============ ESTADÍSTICAS ============

  // Obtener estadísticas de certificados
  getCertificadosStats: async () => {
    const response = await apiClient.get(API_ENDPOINTS.CERTIFICADOS.STATS);
    return response;
  }
};