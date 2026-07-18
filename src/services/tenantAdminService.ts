import api from './api';

const BASE = '/api/tenant-admin';

export type TenantAdminProfile = {
  id: string;
  name?: string;
  email: string;
  phone: string;
  companyName: string;
  companyLogoKey: string;
  emailVerified: boolean;
  createdAt: string;
};

export type Recruiter = {
  id: string;
  name: string;
  companyEmail: string;
  companyName: string;
  companyWebsite: string;
  emailVerified: boolean;
  createdAt: string;
};

export const tenantAdminService = {
  getProfile: async (): Promise<TenantAdminProfile> => {
    const res = await api.get(`${BASE}/me`);
    return res.data.data ?? res.data;
  },

  updateProfile: async (name: string): Promise<TenantAdminProfile> => {
    const res = await api.put(`${BASE}/me`, { name });
    return res.data.data ?? res.data;
  },

  listRecruiters: async (): Promise<Recruiter[]> => {
    const res = await api.get(`${BASE}/recruiters`);
    return res.data;
  },

  createRecruiter: async (data: {
    name: string;
    companyEmail: string;
    password: string;
  }): Promise<Recruiter> => {
    const res = await api.post(`${BASE}/recruiters`, data);
    return res.data.data ?? res.data;
  },

  deleteRecruiter: async (id: string): Promise<void> => {
    await api.delete(`${BASE}/recruiters/${id}`);
  },

  onboard: async (data: { token: string; password: string }) => {
    const res = await api.post(`${BASE}/public/onboard`, data);
    return res.data;
  }
};
