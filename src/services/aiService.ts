import api from './api';
import type { ChatMessage, UserLLMSettings } from '../types';

export const aiService = {
  getChatHistory: async (projectId: string): Promise<ChatMessage[]> => {
    const response = await api.get(`/api/chat/${projectId}/history`);
    return response.data;
  },

  sendMessage: async (projectId: string, message: string): Promise<ChatMessage> => {
    const response = await api.post(`/api/chat/${projectId}/message`, { message });
    return response.data;
  },

  streamMessage: (
    projectId: string,
    message: string,
    onChunk: (chunk: string) => void,
    onDone: () => void,
    onError: (err: Error) => void
  ): (() => void) => {
    const url = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'}/api/chat/${projectId}/stream?message=${encodeURIComponent(message)}`;
    const token = localStorage.getItem('mutex_token');
    const eventSource = new EventSource(token ? `${url}&token=${token}` : url);

    eventSource.onmessage = (event) => {
      if (event.data === '[DONE]') {
        onDone();
        eventSource.close();
      } else {
        onChunk(event.data);
      }
    };

    eventSource.onerror = () => {
      onError(new Error('SSE connection error'));
      eventSource.close();
    };

    return () => eventSource.close();
  },

  saveLLMSettings: async (projectId: string, settings: UserLLMSettings): Promise<void> => {
    await api.put(`/api/projects/${projectId}/llm-settings`, settings);
  },

  getLLMSettings: async (projectId: string): Promise<UserLLMSettings | null> => {
    try {
      const response = await api.get(`/api/projects/${projectId}/llm-settings`);
      return response.data;
    } catch {
      return null;
    }
  },
};
