import api from './api';
import type { OtpVerifyRequest, LoginResponse, User } from '../types';

// All login/verify endpoints return LoginResponse wrapped in ApiResponse:
// { success: true, message: "...", data: LoginResponse }
// This helper unwraps it.
function unwrap<T>(responseData: any): T {
  return responseData?.data ?? responseData;
}

export const authService = {
  loginPractice: async (email: string, password: string): Promise<LoginResponse> => {
    const response = await api.post('/api/auth/login/practice', { email, password });
    return unwrap<LoginResponse>(response.data);
  },

  loginRecruiter: async (companyEmail: string, password: string): Promise<LoginResponse> => {
    const response = await api.post('/api/auth/login/recruiter', { email: companyEmail, password });
    return unwrap<LoginResponse>(response.data);
  },

  loginTenantAdmin: async (email: string, password: string): Promise<LoginResponse> => {
    const response = await api.post('/api/auth/login/tenant-admin', { email, password });
    return unwrap<LoginResponse>(response.data);
  },

  signupPractice: async (data: {
    name: string;
    email: string;
    password: string;
    college: string;
    dob: string;
    passoutYear: number;
    currentCompany?: string;
    linkedinProfile?: string;
  }): Promise<{ message: string }> => {
    const response = await api.post('/api/auth/signup/practice', data);
    return response.data;
  },

  signupRecruiter: async (data: {
    name: string;
    companyEmail: string;
    password: string;
    companyName: string;
    companyWebsite: string;
  }): Promise<{ message: string }> => {
    const response = await api.post('/api/auth/signup/recruiter', data);
    return response.data;
  },

  verifyOtp: async (data: OtpVerifyRequest & { role?: string }): Promise<LoginResponse> => {
    const response = await api.post('/api/auth/verify-email', null, { params: data });
    return unwrap<LoginResponse>(response.data);
  },

  resendOtp: async (email: string, role?: string): Promise<{ message: string }> => {
    const response = await api.post('/api/auth/resend-otp', null, { params: { email, role } });
    return response.data;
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
