import axios from 'axios';
import { API_URL } from '../constants/config.js';

const api = axios.create({ baseURL: API_URL });

// Send the saved login token with every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// One helper for every call: Axios({ method, url, data, params }).
export const Axios = (request) => api(request);

export const getErrorMessage = (error) =>
  error.response?.data?.message || error.message || 'Something went wrong';

// Server-side validation errors as { fieldName: message }.
export const getFieldErrors = (error) =>
  Object.fromEntries((error.response?.data?.errors || []).map((e) => [e.field, e.message]));

export default api;
