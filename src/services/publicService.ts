import axios from 'axios';
import { API_BASE_URL } from './apiConfig';

export interface PublicContactRequest {
  name: string;
  email: string;
  company: string;
  message: string;
  website: string;
}

export interface PublicTenantContext {
  subdomain: string;
  companyName: string;
  companyLogoKey?: string;
  themeColor: string;
  tenantActive: boolean;
}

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

const publicApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const publicService = {
  getTenantContext: async (): Promise<PublicTenantContext> => {
    const response = await publicApi.get('/api/public/tenant-context');
    return unwrap<PublicTenantContext>(response.data);
  },
  submitContact: async (request: PublicContactRequest): Promise<void> => {
    await publicApi.post('/api/public/contact', request);
  },
};
