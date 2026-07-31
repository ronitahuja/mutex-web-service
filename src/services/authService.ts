import api from './api';
import type {
  CandidateInvitationAvailability,
  CandidateLoginResponse,
  LoginResponse,
  User,
} from '../types';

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

  checkCandidateInvitation: async (
    invitationToken: string,
  ): Promise<CandidateInvitationAvailability> => {
    const response = await api.get(
      `/api/auth/candidate-invitations/${encodeURIComponent(invitationToken)}`,
    );
    return unwrap<CandidateInvitationAvailability>(response.data);
  },

  sendCandidateOtp: async (invitationToken: string): Promise<{ message: string }> => {
    const response = await api.post(
      `/api/auth/candidate-invitations/${encodeURIComponent(invitationToken)}/otp`,
    );
    return response.data;
  },

  loginCandidate: async (
    invitationToken: string,
    otp: string,
  ): Promise<CandidateLoginResponse> => {
    const response = await api.post(
      `/api/auth/candidate-invitations/${encodeURIComponent(invitationToken)}/verify`,
      null,
      { params: { otp } },
    );
    return unwrap<CandidateLoginResponse>(response.data);
  },

  getProfile: async (): Promise<User> => {
    const response = await api.get('/api/auth/me');
    return unwrap<User>(response.data);
  },

  updateProfile: async (name: string): Promise<User> => {
    const response = await api.put('/api/auth/me', { name });
    return unwrap<User>(response.data);
  },
};
