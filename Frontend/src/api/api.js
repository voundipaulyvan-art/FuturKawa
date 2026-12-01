import axios from 'axios';
import { demoAdapter } from '../demo/demoApi.js';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

// Version publique en ligne : les requêtes sont servies par une API simulée (src/demo/demoApi.js).
export const IS_DEMO = import.meta.env.VITE_DEMO_MODE === 'true';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  ...(IS_DEMO && { adapter: demoAdapter })
});

export const getLots = () => api.get('/lots');
export const createLot = (data) => api.post('/lots', data);
export const updateLot = (id, data) => api.patch(`/lots/${id}`, data);
export const deleteLot = (id) => api.delete(`/lots/${id}`);
export const getLotById = (id) => api.get(`/lots/${id}`);
export const getLotMeasures = (id) => api.get(`/lots/${id}/measures`);
export const getAlerts = () => api.get('/alerts');
export const resolveAlert = (id) => api.patch(`/alerts/${id}/resolve`);
export const getSensorMeasures = () => api.get('/measures/sensors');
export const sendSensorMeasure = (data) => api.post('/measures/sensors', data);
export const getSensors = () => api.get('/sensors');
export const getThresholds = () => api.get('/settings/thresholds');
export const getEmailConfig = () => api.get('/settings/email');
export const getServiceStatus = () => api.get('/services/status');
export const getDashboard = () => api.get('/dashboard');
export const loginUser = (credentials) => api.post('/auth/login', credentials);
export const logoutUser = () => api.post('/auth/logout');
export const getNotifications = () => api.get('/notifications');
export const markNotificationAsRead = (id) => api.patch(`/notifications/${id}/read`);
// Mesures brutes d'un backend pays (ex: http://localhost:3002) — utilisé par la page Capteurs.
export const getCountryMeasures = (countryApiBase) => api.get(`${countryApiBase}/api/mesures`);

export default api;
