import api from './api';
import type { ChatMessage, UserLLMSettings } from '../types';

export const aiService = {
  getChatHistory: async (projectId: string): Promise<ChatMessage[]> => {
    const response = await api.get(`/api/chat/${projectId}/history`);
    return response.data;
  },

  sendMessage: async (projectId: string, message: string, llmOptionId?: string): Promise<ChatMessage> => {
    const response = await api.post(`/api/chat/${projectId}/message`, { message, llmOptionId });
    return response.data;
  },

  streamMessage: (
    projectId: string,
    message: string,
    onChunk: (chunk: string) => void,
    onDone: () => void,
    onError: (error: Error) => void,
    llmOptionId?: string
  ): (() => void) => {
    const url = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'}/api/chat/${projectId}/stream?message=${encodeURIComponent(message)}${llmOptionId ? `&llmOptionId=${encodeURIComponent(llmOptionId)}` : ''}`;
    const token = localStorage.getItem('mutex_token');
    const abortController = new AbortController();

    fetch(url, {
      method: 'GET',
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      signal: abortController.signal
    }).then(async response => {
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) return;
      
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          onDone();
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              onDone();
              return;
            } else {
              onChunk(data);
            }
          }
        }
      }
    }).catch(err => {
      if (err.name !== 'AbortError') {
        onError(err);
      }
    });

    return () => abortController.abort();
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

