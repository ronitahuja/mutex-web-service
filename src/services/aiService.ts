import api from './api';
import type {
  ApiResponse,
  ChatMessage,
  PageRequest,
  PageResponse,
} from '../types';
import { pageParams } from '../utils/pagination';
import {
  forceTenantLogout,
  TENANT_INACTIVE_CODE,
} from '../utils/tenantAccess';
import { API_BASE_URL } from './apiConfig';
import { useAuthStore } from '../store/authStore';
import { isSessionActive } from '../utils/session';

interface ChatSessionPayload {
  id: string;
  title?: string;
  llmOptionId?: string;
  messages?: ChatMessage[];
  createdAt?: string;
  updatedAt?: string;
}

interface ChatSessionPagePayload {
  id: string;
  title?: string;
  llmOptionId?: string;
  messages: PageResponse<ChatMessage>;
  createdAt?: string;
  updatedAt?: string;
}

export interface AiChatSessionSummary {
  id: string;
  title?: string;
  llmOptionId?: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

function decodeStreamChunk(payload: string): string | null {
  if (payload === '[DONE]') return null;

  try {
    const decoded = JSON.parse(payload) as unknown;
    if (
      typeof decoded === 'object'
      && decoded !== null
      && 'content' in decoded
      && typeof decoded.content === 'string'
    ) {
      return decoded.content;
    }
    if (typeof decoded === 'string') return decoded;
  } catch {
    // Compatibility with an older backend that streamed plain text.
  }

  return payload;
}

function authorizationHeaders(): Record<string, string> {
  const state = useAuthStore.getState();
  const token = isSessionActive(
    state.isAuthenticated,
    state.token,
    state.expiresAt,
  )
    ? state.token
    : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function responseError(response: Response): Promise<Error> {
  const fallback = `AI request failed (${response.status})`;
  try {
    const payload = await response.json() as {
      code?: string;
      message?: string;
    };
    if (
      response.status === 403
      && payload.code === TENANT_INACTIVE_CODE
    ) {
      forceTenantLogout(payload.message);
    }
    return new Error(payload.message || fallback);
  } catch {
    return new Error(fallback);
  }
}

async function requestMessageStream(
  projectId: string,
  message: string,
  llmOptionId: string | undefined,
  chatSessionId: string | undefined,
  signal: AbortSignal,
  onChunk?: (chunk: string) => void,
): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/api/chat/${projectId}/message`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...authorizationHeaders(),
    },
    body: JSON.stringify({ message, llmOptionId, chatSessionId }),
    signal,
  });

  if (!response.ok) {
    throw await responseError(response);
  }
  if (!response.body) {
    throw new Error('The AI response stream could not be opened.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let eventData: string[] = [];
  let fullResponse = '';

  const emitEvent = () => {
    if (eventData.length === 0) return;
    const payload = eventData.join('\n');
    eventData = [];
    const chunk = decodeStreamChunk(payload);
    if (chunk === null) return;
    fullResponse += chunk;
    onChunk?.(chunk);
  };

  const processLine = (line: string) => {
    if (line === '') {
      emitEvent();
      return;
    }
    if (line.startsWith('data:')) {
      const data = line.slice(5);
      eventData.push(data.startsWith(' ') ? data.slice(1) : data);
      return;
    }
    if (
      line.startsWith('event:')
      || line.startsWith('id:')
      || line.startsWith('retry:')
      || line.startsWith(':')
    ) {
      return;
    }

    // Compatibility with a plain-text streaming response.
    eventData.push(line);
  };

  while (true) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });

    const lines = buffer.split(/\r?\n/);
    buffer = done ? '' : lines.pop() || '';
    lines.forEach(processLine);

    if (done) {
      if (buffer) processLine(buffer);
      emitEvent();
      break;
    }
  }

  if (!fullResponse.trim()) {
    throw new Error('The AI provider returned an empty response.');
  }
  return fullResponse;
}

export const aiService = {
  getChatHistory: async (
    projectId: string,
    page = 0,
    size = 50,
  ): Promise<ChatSessionPagePayload> => {
    const response = await api.get<ApiResponse<ChatSessionPagePayload>>(
      `/api/chat/${projectId}/history`,
      { params: { page, size } },
    );
    return response.data.data;
  },

  listChatSessions: async (
    projectId: string,
    request: PageRequest,
  ): Promise<PageResponse<AiChatSessionSummary>> => {
    const response = await api.get<ApiResponse<PageResponse<AiChatSessionSummary>>>(
      `/api/chat/${projectId}/sessions`,
      { params: pageParams(request) },
    );
    return response.data.data;
  },

  createChatSession: async (
    projectId: string,
    llmOptionId?: string,
  ): Promise<ChatSessionPayload> => {
    const response = await api.post<ApiResponse<ChatSessionPayload>>(
      `/api/chat/${projectId}/sessions`,
      { llmOptionId },
    );
    if (!response.data.data) {
      throw new Error('The AI chat could not be created.');
    }
    return response.data.data;
  },

  getChatSession: async (
    projectId: string,
    chatSessionId: string,
    page = 0,
    size = 50,
  ): Promise<ChatSessionPagePayload> => {
    const response = await api.get<ApiResponse<ChatSessionPagePayload>>(
      `/api/chat/${projectId}/sessions/${chatSessionId}`,
      { params: { page, size } },
    );
    if (!response.data.data) {
      throw new Error('The AI chat could not be loaded.');
    }
    return response.data.data;
  },

  sendMessage: async (
    projectId: string,
    message: string,
    llmOptionId?: string,
    chatSessionId?: string,
  ): Promise<ChatMessage> => {
    const abortController = new AbortController();
    const content = await requestMessageStream(
      projectId,
      message,
      llmOptionId,
      chatSessionId,
      abortController.signal,
    );
    return {
      role: 'assistant',
      content,
      timestamp: new Date().toISOString(),
    };
  },

  streamMessage: (
    projectId: string,
    message: string,
    onChunk: (chunk: string) => void,
    onDone: () => void,
    onError: (error: Error) => void,
    llmOptionId?: string,
    chatSessionId?: string,
  ): (() => void) => {
    const abortController = new AbortController();

    requestMessageStream(
      projectId,
      message,
      llmOptionId,
      chatSessionId,
      abortController.signal,
      onChunk,
    )
      .then(() => onDone())
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (err instanceof Error) {
          onError(err);
        } else {
          onError(new Error('The AI request failed.'));
        }
      });

    return () => abortController.abort();
  },

};
