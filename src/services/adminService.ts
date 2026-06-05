import adminApi from './adminAuthService';

const BASE = '/api/admin';

export type AdminTemplate = {
  id: string;
  name: string;
  description: string;
  readme: string;
  difficulty: string;
  tags: string[];
  language: string;
  category: string;
  files: { path: string; content: string; language: string; isDirectory: boolean }[];
  testCases: Record<string, any>;
  dockerImage: string;
  startCommand: string;
  estimatedMinutes: number;
  active: boolean;
  order: number;
};

export type AdminRecruiter = {
  id: string;
  name: string;
  companyEmail: string;
  companyName: string;
  companyWebsite: string;
  emailVerified: boolean;
  createdAt: string;
};

export const adminService = {
  // ── Templates ──────────────────────────────────────────────────
  listTemplates: async (): Promise<AdminTemplate[]> => {
    const res = await adminApi.get(`${BASE}/templates`);
    return res.data;
  },
  getTemplate: async (id: string): Promise<AdminTemplate> => {
    const res = await adminApi.get(`${BASE}/templates/${id}`);
    return res.data;
  },
  getTemplateFileContent: async (id: string, filePath: string): Promise<string> => {
    const res = await adminApi.get(`${BASE}/templates/${id}/file-content`, { params: { path: filePath } });
    return res.data.data ?? '';
  },
  getTemplateFileTree: async (id: string): Promise<string[]> => {
    const res = await adminApi.get(`${BASE}/templates/${id}/files-tree`);
    return res.data.data;
  },
  uploadTemplateFiles: async (id: string, zipBlob: Blob): Promise<string> => {
    const formData = new FormData();
    formData.append('file', zipBlob, `${id}.zip`);
    const res = await adminApi.post(`${BASE}/templates/${id}/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data.data?.key || res.data.key;
  },
  createTemplate: async (t: Partial<AdminTemplate>): Promise<AdminTemplate> => {
    const res = await adminApi.post(`${BASE}/templates`, t);
    return res.data.data ?? res.data;
  },
  updateTemplate: async (id: string, t: Partial<AdminTemplate>): Promise<AdminTemplate> => {
    const res = await adminApi.put(`${BASE}/templates/${id}`, t);
    return res.data.data ?? res.data;
  },
  toggleActive: async (id: string): Promise<AdminTemplate> => {
    const res = await adminApi.patch(`${BASE}/templates/${id}/toggle`);
    return res.data.data ?? res.data;
  },
  deleteTemplate: async (id: string): Promise<void> => {
    await adminApi.delete(`${BASE}/templates/${id}`);
  },
  saveTestCase: async (templateId: string, tcId: string, tc: object): Promise<AdminTemplate> => {
    const res = await adminApi.put(`${BASE}/templates/${templateId}/testcases/${tcId}`, tc);
    return res.data.data ?? res.data;
  },
  deleteTestCase: async (templateId: string, tcId: string): Promise<AdminTemplate> => {
    const res = await adminApi.delete(`${BASE}/templates/${templateId}/testcases/${tcId}`);
    return res.data.data ?? res.data;
  },

  // ── Recruiters ─────────────────────────────────────────────────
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

  // ── Admins (via auth controller) ───────────────────────────────
  listAdmins: async () => {
    const res = await adminApi.get('/api/admin/auth/users');
    return res.data as { id: string; email: string; name: string; createdBy: string; createdAt: string }[];
  },
  addAdmin: async (email: string, password: string, name: string) => {
    const res = await adminApi.post('/api/admin/auth/users', { email, password, name });
    return res.data.data;
  },
  removeAdmin: async (id: string): Promise<void> => {
    await adminApi.delete(`/api/admin/auth/users/${id}`);
  },
};
