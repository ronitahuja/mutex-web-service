import api from './api';
import type {
  ApiResponse as StandardApiResponse,
  PageResponse,
} from '../types';

export interface CommandApprovalRequest {
  projectId: string;
  sessionId: string;
  candidateEmail: string;
  command: string;
  requestedAt: string;
}

export const terminalApprovalService = {
  async getPending(
    projectId: string,
  ): Promise<PageResponse<CommandApprovalRequest>> {
    const response = await api.get<
      StandardApiResponse<PageResponse<CommandApprovalRequest>>
    >(
      `/api/terminal/approvals/${encodeURIComponent(projectId)}`,
      { params: { page: 0, size: 100 } },
    );
    return response.data.data;
  },

  async getAllPending(): Promise<PageResponse<CommandApprovalRequest>> {
    const response = await api.get<
      StandardApiResponse<PageResponse<CommandApprovalRequest>>
    >(
      '/api/terminal/approvals',
      { params: { page: 0, size: 100 } },
    );
    return response.data.data;
  },

  async respond(sessionId: string, approved: boolean): Promise<void> {
    await api.post(
      `/api/terminal/${encodeURIComponent(sessionId)}/approve-command`,
      undefined,
      { params: { approved } },
    );
  },
};
