import api from './api';

export interface InterviewChat {
  id?: string;
  projectId: string;
  candidateEmail: string;
  sender: 'RECRUITER' | 'CANDIDATE';
  message: string;
  timestamp?: string;
}

export const interviewChatService = {
  getChatHistory: async (projectId: string, candidateEmail: string): Promise<InterviewChat[]> => {
    const response = await api.get(`/api/interview/chat/${projectId}/${encodeURIComponent(candidateEmail)}`);
    return response.data;
  },

  saveMessage: async (chat: InterviewChat): Promise<InterviewChat> => {
    const response = await api.post('/api/interview/chat', chat);
    return response.data;
  }
};
