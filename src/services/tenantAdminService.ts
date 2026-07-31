import api from './api';
import type {
  ApiResponse,
  PageRequest,
  PageResponse,
} from '../types';
import { pageParams } from '../utils/pagination';

const BASE = '/api/tenant-admin';

export type TenantAdminProfile = {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  phone: string;
  companyName: string;
  companyLogoKey?: string;
  themeColor?: string;
  numberOfAdmins: number;
  tenantActive: boolean;
  activatedAt?: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
};

export function getTenantLogoUrl(
  companyLogoKey?: string,
  updatedAt?: string,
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

  const apiBaseUrl = String(api.defaults.baseURL || '')
    .replace(/\/+$/, '');
  const version = updatedAt
    ? `?v=${encodeURIComponent(updatedAt)}`
    : '';
  return `${apiBaseUrl}/api/public/logos/${encodeURIComponent(filename)}${version}`;
}

export type Recruiter = {
  id: string;
  tenantId: string;
  name: string;
  companyEmail: string;
  companyWebsite?: string;
  createdBy: string;
  addedByName: string;
  emailVerified: boolean;
  phoneVerified: boolean;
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

  listRecruiters: async (
    request: PageRequest,
  ): Promise<PageResponse<Recruiter>> => {
    const res = await api.get<ApiResponse<PageResponse<Recruiter>>>(
      `${BASE}/recruiters`,
      { params: pageParams(request) },
    );
    return res.data.data;
  },

  createRecruiter: async (data: {
    name: string;
    companyEmail: string;
  }): Promise<Recruiter> => {
    const res = await api.post(`${BASE}/recruiters`, data);
    return res.data.data ?? res.data;
  },

  updateBranding: async (branding: {
    companyName: string;
    themeColor: string;
    logo?: File;
  }): Promise<TenantAdminProfile> => {
    const formData = new FormData();
    formData.append('companyName', branding.companyName);
    formData.append('themeColor', branding.themeColor);
    if (branding.logo) {
      formData.append('file', branding.logo);
    }
    const res = await api.put(
      `${BASE}/branding`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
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
