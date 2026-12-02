// src/core/services/momentoService.js
import { apiClient } from '../api/client';
import { API_ENDPOINTS } from '../api/endpoints';

export const momentoService = {
  // ============ CRUD BÁSICO ============

  // Obtener todos los momentos
  getMomentos: async (params = {}) => {
    const response = await apiClient.get(API_ENDPOINTS.MOMENTOS.GET_ALL, { params });
    return response;
  },

  // Obtener momento por ID
  getMomentoById: async (id) => {
    const response = await apiClient.get(API_ENDPOINTS.MOMENTOS.GET_BY_ID(id));
    return response;
  },

  // Crear momento
  createMomento: async (momentoData) => {
    const response = await apiClient.post(API_ENDPOINTS.MOMENTOS.CREATE, momentoData);
    return response;
  },

  // Actualizar momento
  updateMomento: async (id, momentoData) => {
    const response = await apiClient.put(API_ENDPOINTS.MOMENTOS.UPDATE(id), momentoData);
    return response;
  },

  // Eliminar momento
  deleteMomento: async (id) => {
    const response = await apiClient.delete(API_ENDPOINTS.MOMENTOS.DELETE(id));
    return response;
  },

  // ============ FILTROS ============

  // Obtener momentos por aprendiz
  getMomentosByAprendiz: async (aprendizId) => {
    const response = await apiClient.get(API_ENDPOINTS.MOMENTOS.GET_BY_APRENDIZ(aprendizId));
    return response;
  },

  // Obtener momentos por ficha
  getMomentosByFicha: async (fichaId) => {
    const response = await apiClient.get(API_ENDPOINTS.MOMENTOS.GET_BY_FICHA(fichaId));
    return response;
  },

  // Obtener momentos por tipo
  getMomentosByTipo: async (tipo) => {
    const response = await apiClient.get(API_ENDPOINTS.MOMENTOS.GET_BY_TIPO(tipo));
    return response;
  },

  // ============ CARGA MASIVA ============

  // Carga masiva de momentos
  bulkCreateMomentos: async (momentosData) => {
    const response = await apiClient.post(API_ENDPOINTS.MOMENTOS.BULK_CREATE, { momentos: momentosData });
    return response;
  },

  // ============ ESTADÍSTICAS ============

  // Obtener estadísticas de momentos
  getMomentosStats: async () => {
    const response = await apiClient.get(API_ENDPOINTS.MOMENTOS.STATS);
    return response;
  }
};