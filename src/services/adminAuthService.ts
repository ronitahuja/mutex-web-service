import axios from 'axios';
import { useAdminStore } from '../store/adminAuthStore';
import { isSessionActive } from '../utils/session';

const adminApi = axios.create({ baseURL: 'http://localhost:8080' });

// Inject admin JWT from localStorage on every request
adminApi.interceptors.request.use((config) => {
  const state = useAdminStore.getState();
  if (isSessionActive(
    state.isAuthenticated,
    state.token,
    state.expiresAt,
  ) && state.token) {
    config.headers.Authorization = `Bearer ${state.token}`;
  }
  return config;
});

adminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAdminStore.getState().adminLogout();
      if (!window.location.pathname.startsWith('/admin/login')) {
        window.location.href = '/admin/login';
      }
    }
    return Promise.reject(error);
  }
);

export const adminAuthService = {
  login: async (email: string, password: string) => {
    const res = await adminApi.post('/api/admin/auth/login', { email, password });
    return res.data.data as { token: string; id: string; email: string; name: string };
  },

  listAdmins: async () => {
    const res = await adminApi.get('/api/admin/auth/users');
    return res.data as { id: string; email: string; name: string; createdBy: string; createdAt: string }[];
  },

  addAdmin: async (email: string, password: string, name: string) => {
    const res = await adminApi.post('/api/admin/auth/users', { email, password, name });
    return res.data.data;
  },

  removeAdmin: async (id: string) => {
    await adminApi.delete(`/api/admin/auth/users/${id}`);
  },
};

export default adminApi;
