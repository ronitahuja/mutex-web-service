import api from './api';
import type {
  ApiResponse,
  ExecutionResult,
  PageRequest,
  PageResponse,
  ProjectSession,
} from '../types';
import { pageParams } from '../utils/pagination';

function isProtectedCandidateFile(path: string) {
  const filename = path.replaceAll('\\', '/').split('/').pop()?.toLowerCase() || '';
  return filename === '.mutex-runtime.dockerfile'
    || filename === '.env'
    || filename.startsWith('.env.')
    || filename.endsWith('.env');
}

export const projectService = {
  getMyProjects: async (
    request: PageRequest,
  ): Promise<PageResponse<ProjectSession>> => {
    const response = await api.get<ApiResponse<PageResponse<ProjectSession>>>(
      '/api/candidate/projects',
      { params: pageParams(request) },
    );
    return response.data.data;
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

  getFileTree: async (
    projectId: string,
    request: PageRequest = { page: 0, size: 100 },
  ): Promise<PageResponse<string>> => {
    const response = await api.get<ApiResponse<PageResponse<string>>>(
      `/api/candidate/projects/${projectId}/tree`,
      { params: pageParams(request) },
    );
    const page = response.data.data;
    return {
      ...page,
      items: page.items.filter(path => !isProtectedCandidateFile(path)),
    };
  },

  getFileContent: async (projectId: string, path: string): Promise<string> => {
    const response = await api.get(`/api/candidate/projects/${projectId}/files/content?path=${encodeURIComponent(path)}`);
    return response.data?.data ?? response.data;
  },

  submitProject: async (projectId: string): Promise<ExecutionResult> => {
    // Test suites may legitimately run longer than the API client's global
    // 30-second timeout. Let the backend's per-test limits govern submission.
    const response = await api.post(
      `/api/candidate/projects/${projectId}/submit`,
      undefined,
      { timeout: 0 },
    );
    return response.data?.data ?? response.data;
  },

  completeTimedOutProject: async (projectId: string): Promise<ProjectSession> => {
    const response = await api.post(`/api/candidate/projects/${projectId}/timeout`);
    return response.data?.data ?? response.data;
  },

  finishProject: async (projectId: string): Promise<ProjectSession> => {
    const response = await api.post(`/api/candidate/projects/${projectId}/finish`);
    return response.data?.data ?? response.data;
  },

  updateElapsedTime: async (projectId: string, elapsedSeconds: number): Promise<void> => {
    await api.put(`/api/candidate/projects/${projectId}/timer`, { elapsedSeconds });
  },
};
