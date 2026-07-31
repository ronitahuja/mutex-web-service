import api from './api';
import type {
  ApiResponse,
  PageRequest,
  PageResponse,
} from '../types';
import { pageParams } from '../utils/pagination';

export interface InterviewChat {
  id?: string;
  projectId: string;
  candidateEmail: string;
  sender: 'RECRUITER' | 'CANDIDATE';
  message: string;
  timestamp?: string;
}

export const interviewChatService = {
  getChatHistory: async (
    projectId: string,
    candidateEmail: string,
    request: PageRequest,
  ): Promise<PageResponse<InterviewChat>> => {
    const response = await api.get<ApiResponse<PageResponse<InterviewChat>>>(
      `/api/interview/chat/${projectId}/${encodeURIComponent(candidateEmail)}`,
      { params: pageParams(request) },
    );
    return response.data.data;
  },

  getRecruiterNotifications: async (after: string): Promise<InterviewChat[]> => {
    const response = await api.get('/api/interview/chat/recruiter/notifications', {
      params: { after },
    });
    return response.data;
  },

  saveMessage: async (chat: InterviewChat): Promise<InterviewChat> => {
    const response = await api.post('/api/interview/chat', chat);
    return response.data;
  }
};
