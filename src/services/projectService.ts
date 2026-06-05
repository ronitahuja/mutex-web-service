import api from './api';
import type { Project, ProjectSession, ExecutionResult } from '../types';

export const projectService = {
  getTemplates: async (filters?: {
    category?: string;
    language?: string;
    difficulty?: string;
    search?: string;
  }): Promise<Project[]> => {
    // Uses the generic GET /api/templates alias or /api/projects which returns public templates
    const response = await api.get('/api/templates', { params: filters });
    return response.data?.data ?? response.data;
  },

  getMyProjects: async (): Promise<ProjectSession[]> => {
    const response = await api.get('/api/practice/projects');
    return response.data?.data ?? response.data;
  },

  createFromTemplate: async (templateId: string): Promise<ProjectSession> => {
    // We must provide a name as it's @NotBlank in CreateProjectRequest
    const response = await api.post('/api/practice/projects', { templateId, name: 'Challenge Attempt' });
    return response.data?.data ?? response.data;
  },

  createEmpty: async (name: string, description: string): Promise<ProjectSession> => {
    const response = await api.post('/api/practice/projects', { name, description });
    return response.data?.data ?? response.data;
  },

  getProject: async (projectId: string): Promise<ProjectSession> => {
    const response = await api.get(`/api/practice/projects/${projectId}`);
    return response.data?.data ?? response.data;
  },

  saveFile: async (projectId: string, path: string, content: string): Promise<void> => {
    await api.put(`/api/practice/projects/${projectId}/files/content?path=${encodeURIComponent(path)}`, { content });
  },

  getFileTree: async (projectId: string): Promise<string[]> => {
    const response = await api.get(`/api/practice/projects/${projectId}/tree`);
    return response.data?.data ?? response.data;
  },

  getFileContent: async (projectId: string, path: string): Promise<string> => {
    const response = await api.get(`/api/practice/projects/${projectId}/files/content?path=${encodeURIComponent(path)}`);
    return response.data?.data ?? response.data;
  },

  submitProject: async (projectId: string): Promise<ExecutionResult> => {
    const response = await api.post(`/api/practice/projects/${projectId}/submit`);
    return response.data?.data ?? response.data;
  },

  updateElapsedTime: async (projectId: string, elapsedSeconds: number): Promise<void> => {
    await api.put(`/api/practice/projects/${projectId}/timer`, { elapsedSeconds });
  },
};
