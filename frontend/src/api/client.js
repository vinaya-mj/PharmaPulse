import axios from 'axios';

const rawApiBase = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const resolvedBaseURL = rawApiBase
  ? (rawApiBase.endsWith('/api') ? rawApiBase : `${rawApiBase}/api`)
  : '/api';

const api = axios.create({
  baseURL: resolvedBaseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token and extend timeout for file uploads
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData && (!config.timeout || config.timeout === 15000)) {
      config.timeout = 180000; // 3 minutes for large PDF/image OCR & document uploads
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle unauthorized errors and log diagnostics
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response ? error.response.status : null;
    const url = error.config ? error.config.url : 'unknown';

    // Diagnostic logging without leaking sensitive payloads
    if (status) {
      console.warn(`[PharmaPulse API Warning] HTTP ${status} on ${url}:`, error.response?.data?.detail || error.message);
    } else {
      console.error(`[PharmaPulse Network Error] Failed connection to ${url}:`, error.message);
    }

    if (status === 401) {
      // Avoid redirecting if already on public/auth routes
      const currentPath = window.location.pathname || '';
      const isPublicRoute =
        currentPath === '/' ||
        currentPath.startsWith('/login') ||
        currentPath.startsWith('/register') ||
        currentPath.startsWith('/about') ||
        currentPath.startsWith('/support') ||
        currentPath.startsWith('/how-it-works') ||
        currentPath.startsWith('/privacy') ||
        currentPath.startsWith('/terms');

      if (!isPublicRoute) {
        console.warn('[PharmaPulse Auth] Session expired. Redirecting to login.');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login?expired=true';
      }
    }

    return Promise.reject(error);
  }
);

export default api;

