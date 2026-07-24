import api from './api';
import type { LoginResponse, User } from '../types';

// All login/verify endpoints return LoginResponse wrapped in ApiResponse:
// { success: true, message: "...", data: LoginResponse }
// This helper unwraps it.
function unwrap<T>(responseData: unknown): T {
  if (typeof responseData === 'object' && responseData !== null && 'data' in responseData) {
    return (responseData as { data: T }).data;
  }
  return responseData as T;
}

export const authService = {
  loginRecruiter: async (companyEmail: string, password: string): Promise<LoginResponse> => {
    const response = await api.post('/api/auth/login/recruiter', { email: companyEmail, password });
    return unwrap<LoginResponse>(response.data);
  },

  loginTenantAdmin: async (email: string, password: string): Promise<LoginResponse> => {
    const response = await api.post('/api/auth/login/tenant-admin', { email, password });
    return unwrap<LoginResponse>(response.data);
  },

  sendCandidateOtp: async (email: string, projectId: string): Promise<{ message: string }> => {
    const response = await api.post('/api/auth/send-candidate-otp', null, { params: { email, projectId } });
    return response.data;
  },

  loginCandidate: async (email: string, otp: string, projectId: string): Promise<LoginResponse> => {
    const response = await api.post('/api/auth/login/candidate', null, { params: { email, otp, projectId } });
    return unwrap<LoginResponse>(response.data);
  },

  updateProfile: async (name: string): Promise<User> => {
    const response = await api.put('/api/auth/me', { name });
    return unwrap<User>(response.data);
  },
};
