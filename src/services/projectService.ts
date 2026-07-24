import api from './api';
import type { ProjectSession, ExecutionResult } from '../types';

export const projectService = {
  getMyProjects: async (): Promise<ProjectSession[]> => {
    const response = await api.get('/api/candidate/projects');
    return response.data?.data ?? response.data;
  },

  createFromTemplate: async (projectId: string): Promise<ProjectSession> => {
    const response = await api.post('/api/candidate/projects', { projectId, name: 'Interview Challenge' });
    return response.data?.data ?? response.data;
  },

  getProject: async (projectId: string): Promise<ProjectSession> => {
    const response = await api.get(`/api/candidate/projects/${projectId}`);
    return response.data?.data ?? response.data;
  },

  saveFile: async (projectId: string, path: string, content: string): Promise<void> => {
    await api.put(`/api/candidate/projects/${projectId}/files/content?path=${encodeURIComponent(path)}`, { content });
  },

  getFileTree: async (projectId: string): Promise<string[]> => {
    const response = await api.get(`/api/candidate/projects/${projectId}/tree`);
    return response.data?.data ?? response.data;
  },

  getFileContent: async (projectId: string, path: string): Promise<string> => {
    const response = await api.get(`/api/candidate/projects/${projectId}/files/content?path=${encodeURIComponent(path)}`);
    return response.data?.data ?? response.data;
  },

  submitProject: async (projectId: string): Promise<ExecutionResult> => {
    const response = await api.post(`/api/candidate/projects/${projectId}/submit`);
    return response.data?.data ?? response.data;
  },

  updateElapsedTime: async (projectId: string, elapsedSeconds: number): Promise<void> => {
    await api.put(`/api/candidate/projects/${projectId}/timer`, { elapsedSeconds });
  },
};
