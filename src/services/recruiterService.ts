import api from './api';
import type { RecruiterProject, ProjectAccess, UserLLMSettings } from '../types';

export const recruiterService = {
  getMyProjects: async (): Promise<RecruiterProject[]> => {
    const response = await api.get('/api/recruiter/projects');
    return response.data?.data ?? response.data;
  },

  createProject: async (data: Partial<RecruiterProject>): Promise<RecruiterProject> => {
    const response = await api.post('/api/recruiter/projects', data);
    return response.data?.data ?? response.data;
  },

  uploadProject: async (name: string, description: string, zipFile: File): Promise<RecruiterProject> => {
    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);
    formData.append('file', zipFile);
    const response = await api.post('/api/recruiter/projects/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data?.data ?? response.data;
  },

  generateWithAI: async (name: string, description: string, prompt: string): Promise<RecruiterProject> => {
    const response = await api.post('/api/recruiter/projects/generate', { name, description, prompt });
    return response.data?.data ?? response.data;
  },

  getProject: async (projectId: string): Promise<RecruiterProject> => {
    const response = await api.get(`/api/recruiter/projects/${projectId}`);
    return response.data?.data ?? response.data;
  },

  getProjectFileTree: async (projectId: string): Promise<string[]> => {
    const response = await api.get(`/api/recruiter/projects/${projectId}/files-tree`);
    return response.data?.data ?? [];
  },

  getProjectFileContent: async (projectId: string, path: string): Promise<string> => {
    const response = await api.get(`/api/recruiter/projects/${projectId}/file-content`, { params: { path } });
    return response.data?.data ?? '';
  },

  uploadProjectFiles: async (projectId: string, zipFile: Blob): Promise<string> => {
    const formData = new FormData();
    formData.append('file', zipFile, `${projectId}.zip`);
    const response = await api.post(`/api/recruiter/projects/${projectId}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data?.data?.key || response.data?.key;
  },

  updateProject: async (projectId: string, data: Partial<RecruiterProject>): Promise<RecruiterProject> => {
    const response = await api.put(`/api/recruiter/projects/${projectId}`, data);
    return response.data?.data ?? response.data;
  },

  archiveProject: async (projectId: string): Promise<void> => {
    await api.put(`/api/recruiter/projects/${projectId}/archive`);
  },

  saveTestCase: async (projectId: string, tcId: string, tc: object): Promise<RecruiterProject> => {
    const response = await api.put(`/api/recruiter/projects/${projectId}/testcases/${tcId}`, tc);
    return response.data?.data ?? response.data;
  },

  deleteTestCase: async (projectId: string, tcId: string): Promise<RecruiterProject> => {
    const response = await api.delete(`/api/recruiter/projects/${projectId}/testcases/${tcId}`);
    return response.data?.data ?? response.data;
  },

  inviteCandidate: async (projectId: string, email: string): Promise<ProjectAccess> => {
    const response = await api.post(`/api/recruiter/projects/${projectId}/share`, { emails: [email] });
    return response.data?.data ?? response.data;
  },

  getCandidates: async (projectId: string): Promise<ProjectAccess[]> => {
    const response = await api.get(`/api/recruiter/projects/${projectId}/access`);
    return response.data?.data ?? response.data;
  },

  getCandidateLLMSettings: async (projectId: string, email: string): Promise<UserLLMSettings | null> => {
    try {
      const response = await api.get(`/api/recruiter/projects/${projectId}/candidates/${encodeURIComponent(email)}/llm-settings`);
      return response.data?.data ?? response.data;
    } catch {
      return null;
    }
  },

  saveCandidateLLMSettings: async (projectId: string, email: string, settings: UserLLMSettings): Promise<void> => {
    await api.put(`/api/recruiter/projects/${projectId}/candidates/${encodeURIComponent(email)}/llm-settings`, settings);
  },

  getShareLink: async (projectId: string): Promise<string> => {
    const response = await api.get(`/api/recruiter/projects/${projectId}/share-link`);
    return response.data.link;
  },

  deleteProject: async (projectId: string): Promise<void> => {
    await api.delete(`/api/recruiter/projects/${projectId}`);
  },
};

