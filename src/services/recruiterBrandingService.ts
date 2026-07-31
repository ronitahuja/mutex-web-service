import api from './api';

export type TenantBranding = {
  tenantAdminName?: string;
  tenantAdminEmail?: string;
  tenantAdminPhone?: string;
  companyName: string;
  companyLogoKey?: string;
  themeColor?: string;
  updatedAt?: string;
};

function unwrap<T>(responseData: unknown): T {
  if (
    typeof responseData === 'object'
    && responseData !== null
    && 'data' in responseData
  ) {
    return (responseData as { data: T }).data;
  }
  return responseData as T;
}

export const recruiterBrandingService = {
  get: async (): Promise<TenantBranding> => {
    const response = await api.get('/api/recruiter/branding');
    return unwrap<TenantBranding>(response.data);
  },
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

export const getRecruiterTenantLogoUrl = getTenantLogoUrl;
