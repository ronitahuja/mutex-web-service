import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { isSessionActive } from '../utils/session';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

// ─── Token helpers ──────────────────────────────────────────────────────────
// The hydrated Zustand session is authoritative. A valid token is mirrored to
// mutex_token for the existing real-time consumers; expired state is rejected.
function getStoredToken(): string | null {
  const state = useAuthStore.getState();
  if (isSessionActive(
    state.isAuthenticated,
    state.token,
    state.expiresAt,
  ) && state.token) {
    localStorage.setItem('mutex_token', state.token);
    return state.token;
  }

  localStorage.removeItem('mutex_token');
  return null;
}

function clearSession() {
  useAuthStore.getState().logout();
}

// ─── Axios instance ─────────────────────────────────────────────────────────
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally — clear session, redirect to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearSession();
      // Only redirect if not already on an auth page to prevent loops
      if (!window.location.pathname.startsWith('/login') &&
          !window.location.pathname.startsWith('/signup') &&
          !window.location.pathname.startsWith('/admin/login')) {
        
        if (window.location.pathname.startsWith('/admin')) {
          window.location.href = '/admin/login';
        } else {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
