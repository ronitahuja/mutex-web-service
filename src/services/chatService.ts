import api from './api';

export interface InterviewChat {
  id?: string;
  templateId: string;
  candidateEmail: string;
  sender: 'RECRUITER' | 'CANDIDATE';
  message: string;
  timestamp?: string;
}

export const interviewChatService = {
  getChatHistory: async (templateId: string, candidateEmail: string): Promise<InterviewChat[]> => {
    const response = await api.get(`/api/interview/chat/${templateId}/${encodeURIComponent(candidateEmail)}`);
    return response.data;
  },

  saveMessage: async (chat: InterviewChat): Promise<InterviewChat> => {
    const response = await api.post('/api/interview/chat', chat);
    return response.data;
  }
};
