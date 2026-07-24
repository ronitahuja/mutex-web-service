import api from './api';
import type { Project, ProjectAccess, UserLLMSettings } from '../types';

export const recruiterService = {
  fetchLlmModels: async (
    provider: string,
    apiKey: string,
    endpoint?: string,
  ): Promise<{
    id: string;
    inputTokenLimit: number;
    outputTokenLimit: number;
    maxTokens: number;
  }[]> => {
    const response = await api.post('/api/recruiter/llm/models/fetch', { provider, apiKey, endpoint });
    return response.data?.data ?? response.data;
  },
  discoverMcpTools: async (
    mcpConfig: string,
  ): Promise<{ name: string; description: string }[]> => {
    const response = await api.post('/api/recruiter/llm/tools/discover', {
      mcpConfig,
    });
    return response.data?.data ?? response.data;
  },
  getMyProjects: async (): Promise<Project[]> => {
    const response = await api.get('/api/recruiter/projects');
    return response.data?.data ?? response.data;
  },

  createProject: async (data: Partial<Project>): Promise<Project> => {
    const response = await api.post('/api/recruiter/projects', data);
    return response.data?.data ?? response.data;
  },

  uploadProject: async (name: string, description: string, zipFile: File): Promise<Project> => {
    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);
    formData.append('file', zipFile);
    const response = await api.post('/api/recruiter/projects/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data?.data ?? response.data;
  },

  generateWithAI: async (name: string, description: string, prompt: string): Promise<Project> => {
    const response = await api.post('/api/recruiter/projects/generate', { name, description, prompt });
    return response.data?.data ?? response.data;
  },

  getProject: async (projectId: string): Promise<Project> => {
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
  uploadSkillZip: async (projectId: string, zipFile: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', zipFile);
    const response = await api.post(`/api/recruiter/projects/${projectId}/skills/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data?.data?.key || response.data?.key;
  },



  updateProject: async (projectId: string, data: Partial<Project>): Promise<Project> => {
    const response = await api.put(`/api/recruiter/projects/${projectId}`, data);
    return response.data?.data ?? response.data;
  },

  archiveProject: async (projectId: string): Promise<void> => {
    await api.put(`/api/recruiter/projects/${projectId}/archive`);
  },

  saveTestCase: async (projectId: string, tcId: string, tc: object): Promise<Project> => {
    const response = await api.put(`/api/recruiter/projects/${projectId}/testcases/${tcId}`, tc);
    return response.data?.data ?? response.data;
  },

  deleteTestCase: async (projectId: string, tcId: string): Promise<Project> => {
    const response = await api.delete(`/api/recruiter/projects/${projectId}/testcases/${tcId}`);
    return response.data?.data ?? response.data;
  },

  inviteCandidates: async (projectId: string, emails: string[]): Promise<ProjectAccess> => {
    const response = await api.post(`/api/recruiter/projects/${projectId}/share`, { emails });
    return response.data?.data ?? response.data;
  },

  getCandidates: async (projectId: string): Promise<ProjectAccess[]> => {
    const response = await api.get(`/api/recruiter/projects/${projectId}/access`);
    return response.data?.data ?? response.data;
  },

  revokeAccess: async (projectId: string, email: string): Promise<void> => {
    const response = await api.put(`/api/recruiter/projects/${projectId}/access/${email}/revoke`);
    return response.data?.data ?? response.data;
  },

  getRecording: async (projectId: string, email: string): Promise<any> => {
    const response = await api.get(`/api/recruiter/projects/${projectId}/recordings/${email}`);
    return response.data?.data ?? response.data;
  },

  getCandidatesWithRecordings: async (projectId: string): Promise<string[]> => {
    const response = await api.get(`/api/recruiter/projects/${projectId}/video-recordings/candidates`);
    return response.data?.data ?? response.data;
  },

  getCandidateRecordings: async (projectId: string, email: string): Promise<any[]> => {
    const response = await api.get(`/api/recruiter/projects/${projectId}/video-recordings/candidates/${email}`);
    return response.data?.data ?? response.data;
  },

  getViewUrl: async (recordingS3Key: string): Promise<string> => {
    const response = await api.get(`/api/recruiter/recordings/view-url?recordingS3Key=${encodeURIComponent(recordingS3Key)}`);
    return response.data?.data?.url ?? response.data?.url;
  },

  getCandidateLLMSettings: async (projectId: string, email: string): Promise<UserLLMSettings | null> => {
    try {
      const response = await api.get(`/api/recruiter/projects/${projectId}/settings/llm/${encodeURIComponent(email)}`);
      return response.data?.data ?? response.data;
    } catch {
      return null;
    }
  },

  saveCandidateLLMSettings: async (projectId: string, email: string, settings: UserLLMSettings): Promise<void> => {
    await api.put(`/api/recruiter/projects/${projectId}/settings/llm/${encodeURIComponent(email)}`, settings);
  },

  getShareLink: async (projectId: string): Promise<string> => {
    const response = await api.get(`/api/recruiter/projects/${projectId}/share-link`);
    return response.data.link;
  },

  deleteProject: async (projectId: string): Promise<void> => {
    await api.delete(`/api/recruiter/projects/${projectId}`);
  },

  updateProjectFile: async (projectId: string, path: string, content: string): Promise<void> => {
    await api.put(`/api/recruiter/projects/${projectId}/files?path=${encodeURIComponent(path)}`, { content });
  },

  deleteProjectFile: async (projectId: string, path: string): Promise<void> => {
    await api.delete(`/api/recruiter/projects/${projectId}/files?path=${encodeURIComponent(path)}`);
  },
};


