import React, {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Bot,
  ChevronDown,
  History,
  LoaderCircle,
  Send,
  SquarePen,
  X,
} from 'lucide-react';
import {
  aiService,
  type AiChatSessionSummary,
} from '../../../services/aiService';
import type {
  ChatMessage,
  LlmOptionPublic,
  PageResponse,
} from '../../../types';
import { emptyPage } from '../../../utils/pagination';
import {
  readReloadDraft,
  useReloadDraft,
} from '../../../hooks/useReloadDraft';

const MarkdownMessage = lazy(() =>
  import('../../../components/chat/MarkdownMessage').then((module) => ({
    default: module.MarkdownMessage,
  })),
);

interface AiChatProps {
  projectId: string;
  llmOptions?: LlmOptionPublic[];
  onClose?: () => void;
}

const EMPTY_TITLE = 'New chat';
const THREAD_PAGE_SIZE = 20;
const MESSAGE_PAGE_SIZE = 50;
const CHAT_DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

interface AiChatDraft {
  input: string;
  selectedLlmId: string;
}

function modelLabel(option: LlmOptionPublic): string {
  const provider = option.provider
    .toLowerCase()
    .replace(/(^|[_-])\w/g, (value) => value.replace(/[_-]/, '').toUpperCase());
  return `${option.model} · ${provider}`;
}

function threadTitle(thread: AiChatSessionSummary): string {
  return thread.title?.trim() || EMPTY_TITLE;
}

export const AiChat: React.FC<AiChatProps> = ({
  projectId,
  llmOptions,
  onClose,
}) => {
  const defaultLlmId = llmOptions?.[0]?.id || '';
  const aiDraftKey = `mutex:candidate-ai-draft:${projectId}`;
  const [initialAiDraft] = useState(() => readReloadDraft<AiChatDraft>(
    aiDraftKey,
    {
      input: '',
      selectedLlmId: defaultLlmId,
    },
    CHAT_DRAFT_MAX_AGE_MS,
  ));
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messagePage, setMessagePage] = useState<PageResponse<ChatMessage>>(
    emptyPage(MESSAGE_PAGE_SIZE),
  );
  const [threads, setThreads] = useState<AiChatSessionSummary[]>([]);
  const [threadsPage, setThreadsPage] =
    useState<PageResponse<AiChatSessionSummary>>(
      emptyPage(THREAD_PAGE_SIZE),
    );
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [selectedLlmId, setSelectedLlmId] = useState(
    initialAiDraft.selectedLlmId,
  );
  const [input, setInput] = useState(initialAiDraft.input);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [moreHistoryLoading, setMoreHistoryLoading] = useState(false);
  const [threadLoading, setThreadLoading] = useState(false);
  const [olderMessagesLoading, setOlderMessagesLoading] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [loadError, setLoadError] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const streamCancelRef = useRef<(() => void) | null>(null);
  const threadRequestRef = useRef(0);
  const persistedAiDraft = useMemo<AiChatDraft>(() => ({
    input,
    selectedLlmId,
  }), [input, selectedLlmId]);
  const clearAiDraft = useReloadDraft(aiDraftKey, persistedAiDraft, {
    maxAgeMs: CHAT_DRAFT_MAX_AGE_MS,
  });

  const activeLlmId = llmOptions?.some(
    (option) => option.id === selectedLlmId,
  )
    ? selectedLlmId
    : defaultLlmId;
  const activeThread = threads.find(
    (thread) => thread.id === activeThreadId,
  );

  const refreshThreads = useCallback(async () => {
    const page = await aiService.listChatSessions(projectId, {
      page: 0,
      size: THREAD_PAGE_SIZE,
      sortBy: 'updatedAt',
      sortDirection: 'desc',
    });
    setThreads(page.items);
    setThreadsPage(page);
    return page.items;
  }, [projectId]);

  const openThread = useCallback(async (
    thread: AiChatSessionSummary,
    closeHistory = true,
  ) => {
    if (loading || thread.id === activeThreadId) {
      if (closeHistory) setHistoryOpen(false);
      return;
    }

    const requestId = ++threadRequestRef.current;
    setThreadLoading(true);
    setLoadError('');
    try {
      const session = await aiService.getChatSession(projectId, thread.id);
      if (requestId !== threadRequestRef.current) return;
      setActiveThreadId(session.id);
      setMessages(session.messages.items);
      setMessagePage(session.messages);
      if (
        session.llmOptionId
        && llmOptions?.some((option) => option.id === session.llmOptionId)
      ) {
        setSelectedLlmId(session.llmOptionId);
      }
      if (closeHistory) setHistoryOpen(false);
    } catch (error) {
      if (requestId !== threadRequestRef.current) return;
      setLoadError(error instanceof Error
        ? error.message
        : 'The AI chat could not be loaded.');
    } finally {
      if (requestId === threadRequestRef.current) {
        setThreadLoading(false);
      }
    }
  }, [
    activeThreadId,
    llmOptions,
    loading,
    projectId,
  ]);

  useEffect(() => {
    let disposed = false;
    const loadHistory = async () => {
      setHistoryLoading(true);
      setLoadError('');
      try {
        const page = await aiService.listChatSessions(projectId, {
          page: 0,
          size: THREAD_PAGE_SIZE,
          sortBy: 'updatedAt',
          sortDirection: 'desc',
        });
        if (disposed) return;
        const nextThreads = page.items;
        setThreads(nextThreads);
        setThreadsPage(page);
        if (nextThreads.length > 0) {
          const latest = nextThreads[0];
          const session = await aiService.getChatSession(projectId, latest.id);
          if (disposed) return;
          setActiveThreadId(session.id);
          setMessages(session.messages.items);
          setMessagePage(session.messages);
          if (
            session.llmOptionId
            && llmOptions?.some(
              (option) => option.id === session.llmOptionId,
            )
          ) {
            setSelectedLlmId(session.llmOptionId);
          }
        } else {
          setActiveThreadId(null);
          setMessages([]);
          setMessagePage(emptyPage(MESSAGE_PAGE_SIZE));
        }
      } catch (error) {
        if (!disposed) {
          setLoadError(error instanceof Error
            ? error.message
            : 'AI chat history could not be loaded.');
        }
      } finally {
        if (!disposed) setHistoryLoading(false);
      }
    };

    void loadHistory();
    return () => {
      disposed = true;
      threadRequestRef.current += 1;
      streamCancelRef.current?.();
      streamCancelRef.current = null;
    };
  }, [llmOptions, projectId]);

  const loadOlderMessages = useCallback(async () => {
    if (!activeThreadId || messagePage.last || olderMessagesLoading) return;
    setOlderMessagesLoading(true);
    try {
      const session = await aiService.getChatSession(
        projectId,
        activeThreadId,
        messagePage.page + 1,
        messagePage.size,
      );
      setMessages(current => {
        const keys = new Set(current.map(message => (
          `${message.timestamp}:${message.role}:${message.content}`
        )));
        return [
          ...session.messages.items.filter(message => !keys.has(
            `${message.timestamp}:${message.role}:${message.content}`,
          )),
          ...current,
        ];
      });
      setMessagePage(session.messages);
    } catch (error) {
      setLoadError(error instanceof Error
        ? error.message
        : 'Older messages could not be loaded.');
    } finally {
      setOlderMessagesLoading(false);
    }
  }, [
    activeThreadId,
    messagePage,
    olderMessagesLoading,
    projectId,
  ]);

  const loadMoreThreads = useCallback(async () => {
    if (threadsPage.last || moreHistoryLoading) return;
    setMoreHistoryLoading(true);
    try {
      const page = await aiService.listChatSessions(projectId, {
        page: threadsPage.page + 1,
        size: threadsPage.size,
        sortBy: 'updatedAt',
        sortDirection: 'desc',
      });
      setThreads((current) => [
        ...current,
        ...page.items.filter(next => (
          !current.some(existing => existing.id === next.id)
        )),
      ]);
      setThreadsPage(page);
    } catch (error) {
      setLoadError(error instanceof Error
        ? error.message
        : 'More chats could not be loaded.');
    } finally {
      setMoreHistoryLoading(false);
    }
  }, [
    moreHistoryLoading,
    projectId,
    threadsPage,
  ]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [loading, messages]);

  const handleNewChat = useCallback(() => {
    if (loading) return;
    threadRequestRef.current += 1;
    setActiveThreadId(null);
    setMessages([]);
    setMessagePage(emptyPage(MESSAGE_PAGE_SIZE));
    clearAiDraft();
    setInput('');
    setLoadError('');
    setHistoryOpen(false);
    setSelectedLlmId(defaultLlmId);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }, [clearAiDraft, defaultLlmId, loading]);

  const handleSend = useCallback(async () => {
    const prompt = input.trim();
    if (!prompt || loading || !activeLlmId) return;

    setLoading(true);
    setLoadError('');
    let chatSessionId = activeThreadId;

    try {
      if (!chatSessionId) {
        const created = await aiService.createChatSession(
          projectId,
          activeLlmId,
        );
        chatSessionId = created.id;
        setActiveThreadId(created.id);
        await refreshThreads();
      }

      const userTimestamp = new Date().toISOString();
      const assistantTimestamp = `${userTimestamp}-assistant`;
      const userMessage: ChatMessage = {
        role: 'user',
        content: prompt,
        timestamp: userTimestamp,
      };
      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: '',
        timestamp: assistantTimestamp,
      };

      clearAiDraft();
      setInput('');
      setMessages((previous) => [
        ...previous,
        userMessage,
        assistantMessage,
      ]);

      streamCancelRef.current = aiService.streamMessage(
        projectId,
        prompt,
        (chunk) => {
          setMessages((previous) => previous.map((message) =>
            message.timestamp === assistantTimestamp
              ? { ...message, content: message.content + chunk }
              : message));
        },
        () => {
          streamCancelRef.current = null;
          setLoading(false);
          void refreshThreads();
        },
        (error) => {
          streamCancelRef.current = null;
          setMessages((previous) => previous.map((message) =>
            message.timestamp === assistantTimestamp
              ? { ...message, content: error.message }
              : message));
          setLoading(false);
        },
        activeLlmId,
        chatSessionId,
      );
    } catch (error) {
      setLoadError(error instanceof Error
        ? error.message
        : 'The AI request failed.');
      setLoading(false);
    }
  }, [
    activeLlmId,
    activeThreadId,
    clearAiDraft,
    input,
    loading,
    projectId,
    refreshThreads,
  ]);

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  return (
    <section className="copilot-panel" aria-label="AI assistant">
      <header className="copilot-header">
        <button
          type="button"
          className="copilot-icon-btn"
          onClick={() => setHistoryOpen(true)}
          aria-label="Open AI chat history"
          title="Chat history"
        >
          <History size={18} />
        </button>
        <div className="copilot-header-title">
          <span>AI assistant</span>
          <small>{activeThread ? threadTitle(activeThread) : EMPTY_TITLE}</small>
        </div>
        <div className="copilot-header-actions">
          <button
            type="button"
            className="copilot-icon-btn"
            onClick={handleNewChat}
            disabled={loading}
            aria-label="Start a new AI chat"
            title="New chat"
          >
            <SquarePen size={18} />
          </button>
          {onClose && (
            <button
              type="button"
              className="copilot-icon-btn"
              onClick={onClose}
              aria-label="Close AI chat"
              title="Close AI chat"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </header>

      <button
        type="button"
        className={`copilot-history-scrim${historyOpen ? ' copilot-history-scrim--visible' : ''}`}
        onClick={() => setHistoryOpen(false)}
        aria-label="Close AI chat history"
        tabIndex={historyOpen ? 0 : -1}
      />
      <aside
        className={`copilot-history${historyOpen ? ' copilot-history--open' : ''}`}
        aria-label="AI chat history"
        aria-hidden={!historyOpen}
      >
        <div className="copilot-history-header">
          <div>
            <strong>Chats</strong>
            <span>Saved for this interview</span>
          </div>
          <button
            type="button"
            className="copilot-icon-btn"
            onClick={() => setHistoryOpen(false)}
            aria-label="Close chat history"
          >
            <X size={18} />
          </button>
        </div>
        <button
          type="button"
          className="copilot-new-chat"
          onClick={handleNewChat}
          disabled={loading}
        >
          <SquarePen size={17} />
          New chat
        </button>
        <div className="copilot-history-list">
          {historyLoading ? (
            <div className="copilot-history-state">
              <LoaderCircle className="copilot-spin" size={18} />
              Loading chats…
            </div>
          ) : threads.length === 0 ? (
            <div className="copilot-history-state">
              Your previous chats will appear here.
            </div>
          ) : (
            threads.map((thread) => (
              <button
                type="button"
                key={thread.id}
                className={`copilot-history-item${thread.id === activeThreadId ? ' copilot-history-item--active' : ''}`}
                onClick={() => void openThread(thread)}
                disabled={loading || threadLoading}
              >
                <span>{threadTitle(thread)}</span>
                <small>
                  {thread.messageCount === 1
                    ? '1 message'
                    : `${thread.messageCount} messages`}
                </small>
              </button>
            ))
          )}
          {!historyLoading && !threadsPage.last && (
            <button
              type="button"
              className="copilot-history-item"
              onClick={() => void loadMoreThreads()}
              disabled={moreHistoryLoading}
            >
              <span>
                {moreHistoryLoading ? 'Loading…' : 'Load older chats'}
              </span>
            </button>
          )}
        </div>
      </aside>

      <div className="copilot-messages" aria-live="polite">
        {historyLoading || threadLoading ? (
          <div className="copilot-chat-state">
            <LoaderCircle className="copilot-spin" size={22} />
            <span>Loading conversation…</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="copilot-welcome">
            <span className="copilot-welcome-icon">
              <Bot size={24} />
            </span>
            <h2>How can I help?</h2>
            <p>Ask about the challenge, your code, an error, or a concept.</p>
          </div>
        ) : (
          <>
            {!messagePage.last && (
              <button
                type="button"
                className="candidate-chat-load-older"
                onClick={() => void loadOlderMessages()}
                disabled={olderMessagesLoading}
              >
                {olderMessagesLoading
                  ? 'Loading…'
                  : 'Load older messages'}
              </button>
            )}
            {messages.map((message, index) => (
              <div
                key={`${message.timestamp}-${index}`}
                className={`copilot-msg copilot-msg--${message.role}`}
              >
                {message.role === 'assistant' && (
                  <div className="copilot-bot-avatar" aria-hidden="true">
                    <Bot size={14} />
                  </div>
                )}
                <div className={`copilot-bubble copilot-bubble--${message.role}`}>
                  {message.content ? (
                    <Suspense
                      fallback={(
                        <span className="copilot-markdown-fallback">
                          {message.content}
                        </span>
                      )}
                    >
                      <MarkdownMessage content={message.content} />
                    </Suspense>
                  ) : (
                    <span className="copilot-inline-thinking">
                      <span />
                      <span />
                      <span />
                      <span className="sr-only">AI is responding</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="copilot-input-area">
        {loadError && (
          <div className="copilot-error" role="alert">{loadError}</div>
        )}
        <div className="copilot-composer">
          <textarea
            ref={inputRef}
            className="copilot-textarea"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message AI assistant"
            rows={2}
            disabled={loading || historyLoading || threadLoading}
            aria-label="Message AI assistant"
          />
          <div className="copilot-composer-footer">
            <div className="copilot-model-control">
              {llmOptions && llmOptions.length > 1 ? (
                <>
                  <select
                    value={activeLlmId}
                    onChange={(event) => setSelectedLlmId(event.target.value)}
                    disabled={loading}
                    aria-label="Choose AI model"
                  >
                    {llmOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {modelLabel(option)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} aria-hidden="true" />
                </>
              ) : (
                <span>
                  {llmOptions?.[0]
                    ? modelLabel(llmOptions[0])
                    : 'No model available'}
                </span>
              )}
            </div>
            <span className="copilot-input-hint">Shift + Enter for new line</span>
            <button
              type="button"
              className="copilot-send-btn"
              onClick={() => void handleSend()}
              disabled={!input.trim() || loading || !activeLlmId}
              aria-label="Send message"
              title="Send"
            >
              {loading
                ? <LoaderCircle className="copilot-spin" size={17} />
                : <Send size={17} />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
