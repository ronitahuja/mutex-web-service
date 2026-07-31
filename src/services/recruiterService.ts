import api from './api';
import type {
  ApiResponse,
  PageRequest,
  PageResponse,
  Project,
  ProjectAccess,
  ProjectSavePayload,
} from '../types';
import { pageParams } from '../utils/pagination';

export interface CandidateRecording {
  id: string;
  projectSessionId?: string;
  storageKey?: string;
  status?: 'RECORDING' | 'COMPLETED' | 'FAILED';
  startedAt?: string;
  completedAt?: string;
  durationSeconds?: number;
  totalSizeBytes?: number;
}

export interface RecruiterMcpServer {
  id: string;
  serverLabel: string;
  transport: 'stdio';
  command: 'node' | 'npx' | 'python' | 'python3';
  args: string[];
  environmentVariables: string[];
  tools: { name: string; description: string }[];
  verifiedAt: string;
}

export interface SaveRecruiterMcpServer {
  serverLabel: string;
  mcpConfig?: string;
  selectedTools: string[];
}

export const recruiterService = {
  fetchLlmModels: async (
    provider: string,
    apiKey: string,
    endpoint?: string,
  ): Promise<{
    id: string;
    inputTokenLimit: number;
    outputTokenLimit: number;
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
  getMcpServers: async (): Promise<RecruiterMcpServer[]> => {
    const response = await api.get<ApiResponse<RecruiterMcpServer[]>>(
      '/api/recruiter/mcp-servers',
    );
    return response.data.data;
  },
  createMcpServer: async (
    request: SaveRecruiterMcpServer,
  ): Promise<RecruiterMcpServer> => {
    const response = await api.post<ApiResponse<RecruiterMcpServer>>(
      '/api/recruiter/mcp-servers',
      request,
    );
    return response.data.data;
  },
  updateMcpServer: async (
    serverId: string,
    request: SaveRecruiterMcpServer,
  ): Promise<RecruiterMcpServer> => {
    const response = await api.put<ApiResponse<RecruiterMcpServer>>(
      `/api/recruiter/mcp-servers/${serverId}`,
      request,
    );
    return response.data.data;
  },
  discoverSavedMcpServer: async (
    serverId: string,
  ): Promise<{ name: string; description: string }[]> => {
    const response = await api.post<
      ApiResponse<{ name: string; description: string }[]>
    >(`/api/recruiter/mcp-servers/${serverId}/discover`);
    return response.data.data;
  },
  deleteMcpServer: async (serverId: string): Promise<void> => {
    await api.delete(`/api/recruiter/mcp-servers/${serverId}`);
  },
  getLlmCredential: async (
    projectId: string,
    optionId: string,
  ): Promise<string> => {
    const response = await api.get<ApiResponse<{ apiKey: string }>>(
      `/api/recruiter/projects/${projectId}/llm-options/${optionId}/credential`,
    );
    return response.data.data.apiKey;
  },
  getMyProjects: async (
    request: PageRequest,
  ): Promise<PageResponse<Project>> => {
    const response = await api.get<ApiResponse<PageResponse<Project>>>(
      '/api/recruiter/projects',
      { params: pageParams(request) },
    );
    return response.data.data;
  },

  createProject: async (data: ProjectSavePayload): Promise<Project> => {
    const response = await api.post('/api/recruiter/projects', data);
    return response.data?.data ?? response.data;
  },

  createDraft: async (): Promise<Project> => {
    const response = await api.post('/api/recruiter/projects/draft');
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

  startProjectIndexing: async (projectId: string): Promise<Project> => {
    const response = await api.post(`/api/recruiter/projects/${projectId}/index`);
    return response.data?.data ?? response.data;
  },

  getProjectFileTree: async (
    projectId: string,
    request: PageRequest = { page: 0, size: 100 },
  ): Promise<PageResponse<string>> => {
    const response = await api.get<ApiResponse<PageResponse<string>>>(
      `/api/recruiter/projects/${projectId}/files-tree`,
      { params: pageParams(request) },
    );
    return response.data.data;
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



  updateProject: async (projectId: string, data: ProjectSavePayload): Promise<Project> => {
    const response = await api.put(`/api/recruiter/projects/${projectId}`, data);
    return response.data?.data ?? response.data;
  },

  finalizeProject: async (projectId: string, data: ProjectSavePayload): Promise<Project> => {
    const response = await api.put(`/api/recruiter/projects/${projectId}/finalize`, data);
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

  inviteCandidates: async (projectId: string, emails: string[]): Promise<ProjectAccess[]> => {
    const response = await api.post(`/api/recruiter/projects/${projectId}/share`, { emails });
    return response.data?.data ?? response.data;
  },

  getCandidates: async (
    projectId: string,
    request: PageRequest,
  ): Promise<PageResponse<ProjectAccess>> => {
    const response = await api.get<ApiResponse<PageResponse<ProjectAccess>>>(
      `/api/recruiter/projects/${projectId}/access`,
      { params: pageParams(request) },
    );
    return response.data.data;
  },

  getCandidate: async (
    projectId: string,
    email: string,
  ): Promise<ProjectAccess> => {
    const response = await api.get<ApiResponse<ProjectAccess>>(
      `/api/recruiter/projects/${projectId}/access/${encodeURIComponent(email)}`,
    );
    return response.data.data;
  },

  revokeAccess: async (projectId: string, email: string): Promise<void> => {
    await api.put(
      `/api/recruiter/projects/${projectId}/access/${encodeURIComponent(email)}/revoke`,
    );
  },

  getRecording: async (projectId: string, email: string): Promise<CandidateRecording> => {
    const response = await api.get(
      `/api/recruiter/projects/${projectId}/recordings/${encodeURIComponent(email)}`,
    );
    return response.data?.data ?? response.data;
  },

  downloadRecording: async (recordingId: string): Promise<Blob> => {
    const response = await api.get(`/api/recruiter/recordings/${recordingId}/content`, {
      responseType: 'blob',
    });
    return response.data;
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
