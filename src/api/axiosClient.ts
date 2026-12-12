import axios from 'axios';
import { useAuthStore } from '../store/useAuthStore';

export const API_BASE_URL = 'https://meembackenapk.onrender.com/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
});

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});