import adminApi from './adminAuthService';
import type { Project } from '../types';

const BASE = '/api/admin';

export type AdminRecruiter = {
  id: string;
  name: string;
  companyEmail: string;
  companyName: string;
  companyWebsite: string;
  emailVerified: boolean;
  createdAt: string;
};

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

export const adminService = {
  // ─── Projects ─────────────────────────────────────────────────────────────
  listProjects: async (): Promise<Project[]> => {
    const res = await adminApi.get(`${BASE}/projects`);
    return res.data;
  },
  getProject: async (id: string): Promise<Project> => {
    const res = await adminApi.get(`${BASE}/projects/${id}`);
    return res.data;
  },
  getProjectFileContent: async (id: string, filePath: string): Promise<string> => {
    const res = await adminApi.get(`${BASE}/projects/${id}/file-content`, { params: { path: filePath } });
    return res.data.data ?? '';
  },
  getProjectFileTree: async (id: string): Promise<string[]> => {
    const res = await adminApi.get(`${BASE}/projects/${id}/files-tree`);
    return res.data.data;
  },
  uploadProjectFiles: async (id: string, zipBlob: Blob): Promise<string> => {
    const formData = new FormData();
    formData.append('file', zipBlob, `${id}.zip`);
    const res = await adminApi.post(`${BASE}/projects/${id}/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data.data?.key || res.data.key;
  },
  createProject: async (t: Partial<Project>): Promise<Project> => {
    const res = await adminApi.post(`${BASE}/projects`, t);
    return res.data.data ?? res.data;
  },
  generateProject: async (description: string, difficulty: string, category: string, language: string): Promise<Project> => {
    const res = await adminApi.post(`${BASE}/projects/generate`, { description, difficulty, category, language });
    return res.data.data ?? res.data;
  },
  updateProject: async (id: string, t: Partial<Project>): Promise<Project> => {
    const res = await adminApi.put(`${BASE}/projects/${id}`, t);
    return res.data.data ?? res.data;
  },
  toggleActive: async (id: string): Promise<Project> => {
    const res = await adminApi.patch(`${BASE}/projects/${id}/toggle`);
    return res.data.data ?? res.data;
  },
  deleteProject: async (id: string): Promise<void> => {
    await adminApi.delete(`${BASE}/projects/${id}`);
  },
  saveTestCase: async (projectId: string, tcId: string, tc: object): Promise<Project> => {
    const res = await adminApi.put(`${BASE}/projects/${projectId}/testcases/${tcId}`, tc);
    return res.data.data ?? res.data;
  },
  deleteTestCase: async (projectId: string, tcId: string): Promise<Project> => {
    const res = await adminApi.delete(`${BASE}/projects/${projectId}/testcases/${tcId}`);
    return res.data.data ?? res.data;
  },

  // ─── Recruiters ─────────────────────────────────────────────────────────
  listRecruiters: async (): Promise<AdminRecruiter[]> => {
    const res = await adminApi.get(`${BASE}/recruiters`);
    return res.data;
  },
  createRecruiter: async (data: {
    name: string; companyEmail: string; password: string;
    companyName: string; companyWebsite?: string;
  }): Promise<AdminRecruiter> => {
    const res = await adminApi.post(`${BASE}/recruiters`, data);
    return res.data.data ?? res.data;
  },
  deleteRecruiter: async (id: string): Promise<void> => {
    await adminApi.delete(`${BASE}/recruiters/${id}`);
  },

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
  listAdmins: async () => {
    const res = await adminApi.get('/api/admin/auth/users');
    return res.data as { id: string; email: string; name: string; createdBy: string; createdAt: string }[];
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
