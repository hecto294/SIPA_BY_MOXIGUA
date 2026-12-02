// src/core/services/charlaService.js
import { apiClient } from '../api/client';
import { API_ENDPOINTS } from '../api/endpoints';

export const charlaService = {
  // ============ CRUD BÁSICO ============

  // Obtener todas las charlas
  getCharlas: async (params = {}) => {
    const response = await apiClient.get(API_ENDPOINTS.CHARLAS.GET_ALL, { params });
    return response;
  },

  // Obtener charla por ID
  getCharlaById: async (id) => {
    const response = await apiClient.get(API_ENDPOINTS.CHARLAS.GET_BY_ID(id));
    return response;
  },

  // Crear charla
  createCharla: async (charlaData) => {
    const response = await apiClient.post(API_ENDPOINTS.CHARLAS.CREATE, charlaData);
    return response;
  },

  // Actualizar charla
  updateCharla: async (id, charlaData) => {
    const response = await apiClient.put(API_ENDPOINTS.CHARLAS.UPDATE(id), charlaData);
    return response;
  },

  // Eliminar charla
  deleteCharla: async (id) => {
    const response = await apiClient.delete(API_ENDPOINTS.CHARLAS.DELETE(id));
    return response;
  },

  // ============ FILTROS ============

  // Obtener charlas por instructor
  getCharlasByInstructor: async (instructorId) => {
    const response = await apiClient.get(API_ENDPOINTS.CHARLAS.GET_BY_INSTRUCTOR(instructorId));
    return response;
  },

  // Obtener charlas por ficha
  getCharlasByFicha: async (fichaId) => {
    const response = await apiClient.get(API_ENDPOINTS.CHARLAS.GET_BY_FICHA(fichaId));
    return response;
  },

  // Obtener charlas por fecha
  getCharlasByFecha: async (fecha) => {
    const response = await apiClient.get(API_ENDPOINTS.CHARLAS.GET_BY_FECHA(fecha));
    return response;
  },

  // Obtener charlas programadas
  getCharlasProgramadas: async () => {
    const response = await apiClient.get(API_ENDPOINTS.CHARLAS.GET_PROGRAMADAS);
    return response;
  },

  // ============ ASISTENCIA ============

  // Registrar asistencia a charla
  registrarAsistencia: async (charlaId, aprendizId) => {
    const response = await apiClient.patch(API_ENDPOINTS.CHARLAS.REGISTRAR_ASISTENCIA(charlaId), { aprendizId });
    return response;
  },

  // Obtener asistentes de una charla
  getAsistentes: async (charlaId) => {
    const response = await apiClient.get(API_ENDPOINTS.CHARLAS.GET_ASISTENTES(charlaId));
    return response;
  },

  // ============ ESTADÍSTICAS ============

  // Obtener estadísticas de charlas
  getCharlasStats: async () => {
    const response = await apiClient.get(API_ENDPOINTS.CHARLAS.STATS);
    return response;
  }
};