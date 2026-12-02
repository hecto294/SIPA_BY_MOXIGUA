// src/core/services/uploadService.js
import { apiClient } from '../api/client';
import { API_ENDPOINTS } from '../api/endpoints';

export const uploadService = {
  // ============ CARGA MASIVA DE USUARIOS ============
  
  uploadUsers: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await apiClient.post(API_ENDPOINTS.UPLOAD.USERS, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response;
  },

  // ============ CARGA MASIVA DE FICHAS ============
  
  uploadFichas: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await apiClient.post(API_ENDPOINTS.UPLOAD.FICHAS, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response;
  },

  // ============ CARGA MASIVA DE EMPRESAS ============
  
  uploadEmpresas: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await apiClient.post(API_ENDPOINTS.UPLOAD.EMPRESAS, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response;
  },

  // ============ CARGA MASIVA DE BITÁCORAS ============
  
  uploadBitacoras: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await apiClient.post(API_ENDPOINTS.UPLOAD.BITACORAS, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response;
  },

  // ============ CARGA MASIVA DE CERTIFICADOS ============
  
  uploadCertificados: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await apiClient.post(API_ENDPOINTS.UPLOAD.CERTIFICADOS, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response;
  },

  // ============ DESCARGA DE PLANTILLAS ============
  
  downloadTemplate: async (type) => {
    const response = await apiClient.get(API_ENDPOINTS.UPLOAD.TEMPLATE(type), {
      responseType: 'blob',
    });
    
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `plantilla_${type}.xlsx`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    
    return response;
  },

  // ============ ESTADO DE CARGA ============
  
  getUploadStatus: async (uploadId) => {
    const response = await apiClient.get(API_ENDPOINTS.UPLOAD.STATUS(uploadId));
    return response;
  },

  // Cancelar carga masiva
  cancelUpload: async (uploadId) => {
    const response = await apiClient.delete(API_ENDPOINTS.UPLOAD.CANCEL(uploadId));
    return response;
  },

  // ============ OBTENER HISTORIAL DE CARGAS ============
  
  getUploadHistory: async (params = {}) => {
    const response = await apiClient.get(API_ENDPOINTS.UPLOAD.HISTORY, { params });
    return response;
  }
};