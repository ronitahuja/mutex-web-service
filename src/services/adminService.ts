import adminApi from './adminAuthService';
import type {
  ApiResponse,
  PageRequest,
  PageResponse,
} from '../types';
import { pageParams } from '../utils/pagination';

const BASE = '/api/admin';

export type AdminTenant = {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  phone: string;
  companyName: string;
  companyLogoKey: string;
  themeColor?: string;
  numberOfAdmins: number;
  tenantActive: boolean;
  activatedAt?: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdBy: string;
  createdAt: string;
};

export type AdminTenantSettings = {
  id: string;
  subdomain: string;
  companyName: string;
  companyLogoKey: string;
  themeColor: string;
  numberOfAdmins: number;
  tenantActive: boolean;
  activatedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdBy: string;
  createdAt: string;
};

export const adminService = {
  // ─── Tenants ────────────────────────────────────────────────────────────
  listTenants: async (
    request: PageRequest,
  ): Promise<PageResponse<AdminTenantSettings>> => {
    const res = await adminApi.get<ApiResponse<PageResponse<AdminTenantSettings>>>(
      `${BASE}/tenants`,
      { params: pageParams(request) },
    );
    return res.data.data;
  },
  createTenant: async (data: {
    companyName: string;
    subdomain: string;
    themeColor: string;
    logo: File;
  }): Promise<AdminTenantSettings> => {
    const formData = new FormData();
    formData.append('companyName', data.companyName);
    formData.append('subdomain', data.subdomain);
    formData.append('themeColor', data.themeColor);
    formData.append('file', data.logo);
    const res = await adminApi.post(`${BASE}/tenants`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data ?? res.data;
  },
  updateTenant: async (
    tenantId: string,
    data: {
      companyName: string;
      subdomain: string;
      themeColor: string;
      logo?: File;
    },
  ): Promise<AdminTenantSettings> => {
    const formData = new FormData();
    formData.append('companyName', data.companyName);
    formData.append('subdomain', data.subdomain);
    formData.append('themeColor', data.themeColor);
    if (data.logo) {
      formData.append('file', data.logo);
    }
    const res = await adminApi.put(
      `${BASE}/tenants/${tenantId}`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return res.data.data ?? res.data;
  },

  // ─── Tenant Admins ──────────────────────────────────────────────────────
  listTenantAdmins: async (
    request: PageRequest,
  ): Promise<PageResponse<AdminTenant>> => {
    const res = await adminApi.get<ApiResponse<PageResponse<AdminTenant>>>(
      `${BASE}/tenant-admins`,
      { params: pageParams(request) },
    );
    return res.data.data;
  },
  createTenantAdmin: async (data: {
    name: string;
    email: string;
    phone: string;
    tenantId: string;
  }): Promise<AdminTenant> => {
    const formData = new FormData();
    formData.append('name', data.name);
    formData.append('email', data.email);
    formData.append('phone', data.phone);
    formData.append('tenantId', data.tenantId);
    const res = await adminApi.post(`${BASE}/tenant-admins`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data ?? res.data;
  },
  updateTenantAdmin: async (id: string, data: {
    name: string;
    email: string;
    phone: string;
    tenantId: string;
  }): Promise<AdminTenant> => {
    const formData = new FormData();
    formData.append('name', data.name);
    formData.append('email', data.email);
    formData.append('phone', data.phone);
    formData.append('tenantId', data.tenantId);
    const res = await adminApi.put(`${BASE}/tenant-admins/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data ?? res.data;
  },
  setTenantActive: async (
    tenantId: string,
    active: boolean,
  ): Promise<void> => {
    await adminApi.patch(`${BASE}/tenants/${tenantId}/status`, {
      active,
    });
  },
  deactivateTenantAdmin: async (id: string): Promise<void> => {
    await adminApi.delete(`${BASE}/tenant-admins/${id}`);
  },

  // ─── Admins (via auth controller) ──────────────────────────────────────
  listAdmins: async (
    request: PageRequest,
  ): Promise<PageResponse<AdminUser>> => {
    const res = await adminApi.get<ApiResponse<PageResponse<AdminUser>>>(
      '/api/admin/auth/users',
      { params: pageParams(request) },
    );
    return res.data.data;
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

export function getAdminTenantLogoUrl(
  companyLogoKey?: string,
): string | undefined {
  const filename = companyLogoKey
    ?.replaceAll('\\', '/')
    .split('/')
    .pop();
  if (
    !filename
    || !/^[a-zA-Z0-9_-]+\.(png|jpe?g|gif|webp|svg)$/.test(filename)
  ) {
    return undefined;
  }

  const apiBaseUrl = String(adminApi.defaults.baseURL || '')
    .replace(/\/+$/, '');
  return `${apiBaseUrl}/api/public/logos/${encodeURIComponent(filename)}`;
}
