import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

// ─── Token helpers ──────────────────────────────────────────────────────────
// Zustand persist stores under 'mutex-auth' as { state: { token, ... }, version }
// We also write 'mutex_token' explicitly in setAuth for direct reads.
// This helper checks BOTH places so the token is always found regardless of
// which code path set it first.
function getStoredToken(): string | null {
  // 1. Fast path: direct key (set by authStore.setAuth)
  const direct = localStorage.getItem('mutex_token');
  if (direct) return direct;

  // 2. Zustand store state (in-memory, already hydrated)
  try {
    const storeState = useAuthStore.getState();
    if (storeState?.token) {
      localStorage.setItem('mutex_token', storeState.token);
      return storeState.token;
    }
  } catch { /* ignore */ }

  // 3. Zustand persist blob
  try {
    const blob = localStorage.getItem('mutex-auth');
    if (blob) {
      const parsed = JSON.parse(blob);
      const token = parsed?.state?.token;
      if (token) {
        // Sync back to the direct key so future reads are fast
        localStorage.setItem('mutex_token', token);
        return token;
      }
    }
  } catch {
    // ignore parse errors
  }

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
