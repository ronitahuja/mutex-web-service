import adminApi from './adminAuthService';

const BASE = '/api/admin';

export type AdminTenant = {
  id: string;
  name?: string;
  email: string;
  phone: string;
  companyName: string;
  companyLogoKey: string;
  emailVerified: boolean;
  createdAt: string;
};

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  createdBy: string;
  createdAt: string;
};

export const adminService = {
  // ─── Tenant Admins ──────────────────────────────────────────────────────
  listTenantAdmins: async (): Promise<AdminTenant[]> => {
    const res = await adminApi.get(`${BASE}/tenant-admins`);
    return res.data;
  },
  createTenantAdmin: async (data: {
    email: string; phone: string; companyName: string; logo: File;
  }): Promise<AdminTenant> => {
    const formData = new FormData();
    formData.append('email', data.email);
    formData.append('phone', data.phone);
    formData.append('companyName', data.companyName);
    formData.append('file', data.logo);
    const res = await adminApi.post(`${BASE}/tenant-admins`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data ?? res.data;
  },
  updateTenantAdmin: async (id: string, data: {
    email: string; phone: string; companyName: string; logo?: File;
  }): Promise<AdminTenant> => {
    const formData = new FormData();
    formData.append('email', data.email);
    formData.append('phone', data.phone);
    formData.append('companyName', data.companyName);
    if (data.logo) {
      formData.append('file', data.logo);
    }
    const res = await adminApi.put(`${BASE}/tenant-admins/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data ?? res.data;
  },

  // ─── Admins (via auth controller) ──────────────────────────────────────
  listAdmins: async (): Promise<AdminUser[]> => {
    const res = await adminApi.get('/api/admin/auth/users');
    return res.data;
  },
  addAdmin: async (email: string, password: string, name: string) => {
    const res = await adminApi.post('/api/admin/auth/users', { email, password, name });
    return res.data.data;
  },
  updateAdmin: async (id: string, email: string, name: string, password?: string) => {
    const res = await adminApi.put(`/api/admin/auth/users/${id}`, { email, name, password });
    return res.data.data;
  },
  removeAdmin: async (id: string): Promise<void> => {
    await adminApi.delete(`/api/admin/auth/users/${id}`);
  },
};
