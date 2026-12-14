import axios from 'axios';

const rawApiBase = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const isVercelHosted =
  typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
const resolvedBaseURL = rawApiBase
  ? (rawApiBase.endsWith('/api') ? rawApiBase : `${rawApiBase}/api`)
  : isVercelHosted
  ? 'https://pharmapulse-backend-jbqb.onrender.com/api'
  : '/api';

const api = axios.create({
  baseURL: resolvedBaseURL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Clear any legacy localStorage auth so browser reopen always requires fresh sign-in
try {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
} catch {
  // Ignore storage restrictions
}

// Request interceptor to attach JWT token and extend timeout for file uploads
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
      // Let the browser/Axios set multipart/form-data with the exact boundary automatically
      if (config.headers && typeof config.headers.delete === 'function') {
        config.headers.delete('Content-Type');
      } else if (config.headers) {
        delete config.headers['Content-Type'];
      }
      if (!config.timeout || config.timeout === 60000) {
        config.timeout = 180000; // 3 minutes for large PDF/image OCR & document uploads
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle transient cold-start retries and unauthorized errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const status = error.response ? error.response.status : null;
    const url = config ? config.url : 'unknown';

    // Retry once on cold-start network/timeout errors when no HTTP response was received
    if (
      !status &&
      config &&
      !config._retriedOnce &&
      (config.method === 'get' || String(url).includes('/auth/'))
    ) {
      config._retriedOnce = true;
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return api(config);
    }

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
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login?expired=true';
      }
    }

    return Promise.reject(error);
  }
);

export default api;

