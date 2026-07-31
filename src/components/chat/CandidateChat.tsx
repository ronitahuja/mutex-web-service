import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  LoaderCircle,
  MessageCircle,
  Send,
  X,
} from 'lucide-react';
import { interviewChatService } from '../../services/chatService';
import type { InterviewChat } from '../../services/chatService';
import {
  enableNotificationSound,
  playNotificationSound,
} from '../../utils/notificationSound';
import {
  readReloadDraft,
  useReloadDraft,
} from '../../hooks/useReloadDraft';
import './CandidateChat.css';

interface CandidateChatProps {
  projectId: string;
  candidateEmail: string;
  onSendMessage: (text: string) => void;
}

export interface CandidateChatHandle {
  receiveMessage: (text: string) => void;
}

const CHAT_PAGE_SIZE = 50;

function chatKey(message: InterviewChat) {
  return message.id
    || `${message.timestamp || ''}:${message.sender}:${message.message}`;
}

function mergeChronologically(
  current: InterviewChat[],
  incoming: InterviewChat[],
) {
  const merged = new Map<string, InterviewChat>();
  [...current, ...incoming].forEach(message => {
    merged.set(chatKey(message), message);
  });
  return [...merged.values()].sort((left, right) => (
    (Date.parse(left.timestamp || '') || 0)
    - (Date.parse(right.timestamp || '') || 0)
  ));
}

const CandidateChat = forwardRef<CandidateChatHandle, CandidateChatProps>(({
  projectId,
  candidateEmail,
  onSendMessage,
}, ref) => {
  const messageDraftKey = `mutex:candidate-chat-draft:${projectId}:${candidateEmail}`;
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<InterviewChat[]>([]);
  const [text, setText] = useState(() => readReloadDraft(
    messageDraftKey,
    '',
    7 * 24 * 60 * 60 * 1000,
  ));
  const clearMessageDraft = useReloadDraft(messageDraftKey, text, {
    maxAgeMs: 7 * 24 * 60 * 60 * 1000,
  });
  const [unreadCount, setUnreadCount] = useState(0);
  const [oldestLoadedPage, setOldestLoadedPage] = useState(0);
  const [historyTotalPages, setHistoryTotalPages] = useState(0);
  const [olderLoading, setOlderLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isOpenRef = useRef(false);
  const initializedRef = useRef(false);
  const seenServerMessagesRef = useRef(new Set<string>());
  const websocketMessagesRef = useRef<Array<{ text: string; receivedAt: number }>>([]);
  const readCursorKey = `mutex-candidate-chat-read:${projectId}:${candidateEmail}`;
  const lastReadAtRef = useRef(Number(localStorage.getItem(readCursorKey)) || 0);

  const markRecruiterMessagesRead = useCallback((
    chatMessages: InterviewChat[],
    fallbackTimestamp = Date.now(),
  ) => {
    const latestRecruiterMessage = chatMessages
      .filter(message => message.sender === 'RECRUITER')
      .reduce((latest, message) => {
        const timestamp = Date.parse(message.timestamp || '') || fallbackTimestamp;
        return Math.max(latest, timestamp);
      }, lastReadAtRef.current);
    lastReadAtRef.current = latestRecruiterMessage;
    localStorage.setItem(readCursorKey, String(latestRecruiterMessage));
  }, [readCursorKey]);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    enableNotificationSound();
  }, []);

  const refreshHistory = useCallback(async () => {
    const historyPage = await interviewChatService.getChatHistory(
      projectId,
      candidateEmail,
      {
        page: 0,
        size: CHAT_PAGE_SIZE,
        sortBy: 'timestamp',
        sortDirection: 'desc',
      },
    );
    const history = historyPage.items;
    setHistoryTotalPages(historyPage.totalPages);
    const now = Date.now();
    websocketMessagesRef.current = websocketMessagesRef.current.filter(
      pending => now - pending.receivedAt < 15_000,
    );

    let newRecruiterMessages = 0;
    let initialUnreadMessages = 0;
    history.forEach((message) => {
      if (!message.id) return;
      const isNew = !seenServerMessagesRef.current.has(message.id);
      seenServerMessagesRef.current.add(message.id);
      if (message.sender !== 'RECRUITER') return;
      if (!initializedRef.current) {
        const messageTime = Date.parse(message.timestamp || '') || 0;
        if (messageTime > lastReadAtRef.current) initialUnreadMessages += 1;
        return;
      }
      if (!isNew) return;

      const websocketMatch = websocketMessagesRef.current.findIndex(
        pending => pending.text === message.message,
      );
      if (websocketMatch >= 0) {
        websocketMessagesRef.current.splice(websocketMatch, 1);
      } else {
        newRecruiterMessages += 1;
      }
    });

    setMessages(current => {
      if (!initializedRef.current) return history;
      const persistedRecruiterMessages = new Set(
        history
          .filter(message => message.sender === 'RECRUITER')
          .map(message => message.message),
      );
      const withoutPersistedWebsocketCopies = current.filter(message => (
        !message.id?.startsWith('websocket-')
        || !persistedRecruiterMessages.has(message.message)
      ));
      return mergeChronologically(
        withoutPersistedWebsocketCopies,
        history,
      );
    });
    if (!initializedRef.current && initialUnreadMessages > 0 && !isOpenRef.current) {
      setUnreadCount(initialUnreadMessages);
    }
    if (newRecruiterMessages > 0) {
      if (!isOpenRef.current) {
        setUnreadCount(count => count + newRecruiterMessages);
      }
      playNotificationSound();
    }
    if (isOpenRef.current) {
      markRecruiterMessagesRead(history);
      setUnreadCount(0);
    }
    initializedRef.current = true;
  }, [candidateEmail, markRecruiterMessagesRead, projectId]);

  const loadOlderMessages = useCallback(async () => {
    const nextPageNumber = oldestLoadedPage + 1;
    if (nextPageNumber >= historyTotalPages || olderLoading) return;
    setOlderLoading(true);
    try {
      const page = await interviewChatService.getChatHistory(
        projectId,
        candidateEmail,
        {
          page: nextPageNumber,
          size: CHAT_PAGE_SIZE,
          sortBy: 'timestamp',
          sortDirection: 'desc',
        },
      );
      setMessages(current => mergeChronologically(current, page.items));
      setOldestLoadedPage(nextPageNumber);
      setHistoryTotalPages(page.totalPages);
    } catch (error) {
      console.error('Failed to load older chat messages:', error);
    } finally {
      setOlderLoading(false);
    }
  }, [
    candidateEmail,
    historyTotalPages,
    olderLoading,
    oldestLoadedPage,
    projectId,
  ]);

  useEffect(() => {
    initializedRef.current = false;
    setOldestLoadedPage(0);
    setHistoryTotalPages(0);
    seenServerMessagesRef.current.clear();
    websocketMessagesRef.current = [];
    void refreshHistory().catch(error => {
      console.error('Failed to load chat history:', error);
    });
    const timer = window.setInterval(() => {
      void refreshHistory().catch(() => undefined);
    }, 3_000);
    return () => window.clearInterval(timer);
  }, [refreshHistory]);

  const receiveMessage = useCallback((message: string) => {
    const receivedAt = Date.now();
    const recentlyReceived = websocketMessagesRef.current.some(
      pending => pending.text === message && receivedAt - pending.receivedAt < 1_500,
    );
    if (recentlyReceived) return;

    websocketMessagesRef.current.push({ text: message, receivedAt });
    const incomingMessage: InterviewChat = {
      id: `websocket-${receivedAt}`,
      projectId,
      candidateEmail,
      sender: 'RECRUITER',
      message,
      timestamp: new Date(receivedAt).toISOString(),
    };
    setMessages(prev => [...prev, incomingMessage]);
    if (!isOpenRef.current) setUnreadCount(count => count + 1);
    else markRecruiterMessagesRead([incomingMessage], receivedAt);
    playNotificationSound();
    window.setTimeout(() => {
      void refreshHistory().catch(() => undefined);
    }, 750);
  }, [
    candidateEmail,
    markRecruiterMessagesRead,
    projectId,
    refreshHistory,
  ]);

  useImperativeHandle(ref, () => ({ receiveMessage }), [receiveMessage]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages]);

  const handleOpen = () => {
    isOpenRef.current = true;
    setIsOpen(true);
    setUnreadCount(0);
    markRecruiterMessagesRead(messages);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    const newMsg: InterviewChat = {
      projectId,
      candidateEmail,
      sender: 'CANDIDATE',
      message: text.trim(),
    };

    clearMessageDraft();
    setText('');
    const optimisticId = `candidate-${Date.now()}`;
    setMessages(prev => [...prev, {
      ...newMsg,
      id: optimisticId,
      timestamp: new Date().toISOString(),
    }]);
    
    // Send via WS
    onSendMessage(newMsg.message);
    
    // Save to DB
    try {
      const saved = await interviewChatService.saveMessage(newMsg);
      setMessages(prev => prev.map(message => (
        message.id === optimisticId ? saved : message
      )));
      if (saved.id) seenServerMessagesRef.current.add(saved.id);
    } catch (err) {
      console.error('Failed to save message:', err);
    }
  };

  return (
    <div className="candidate-chat-wrapper">
      {!isOpen && (
        <button
          type="button"
          className="candidate-chat-btn"
          onClick={handleOpen}
          aria-label={unreadCount > 0
            ? `Open recruiter chat, ${unreadCount} unread messages`
            : 'Open recruiter chat'}
        >
          <MessageCircle size={24} aria-hidden="true" />
          {unreadCount > 0 && <span className="candidate-chat-badge">{unreadCount}</span>}
        </button>
      )}

      {isOpen && (
        <aside className="candidate-chat-window" aria-label="Recruiter chat">
          <div className="candidate-chat-header">
            <div className="candidate-chat-header__identity">
              <div className="recruiter-avatar">R</div>
              <span>Recruiter</span>
            </div>
            <button
              type="button"
              className="candidate-chat-close"
              onClick={() => {
                isOpenRef.current = false;
                setIsOpen(false);
              }}
              aria-label="Close recruiter chat"
            >
              <X size={18} />
            </button>
          </div>
          
          <div className="candidate-chat-messages">
            {oldestLoadedPage + 1 < historyTotalPages && (
              <button
                type="button"
                className="candidate-chat-load-older"
                onClick={() => void loadOlderMessages()}
                disabled={olderLoading}
              >
                {olderLoading && (
                  <LoaderCircle size={14} aria-hidden="true" />
                )}
                {olderLoading ? 'Loading…' : 'Load older messages'}
              </button>
            )}
            {messages.map((m, i) => (
              <div key={m.id || `${m.timestamp}-${i}`} className={`chat-bubble-row ${m.sender === 'CANDIDATE' ? 'candidate' : 'recruiter'}`}>
                <div className="chat-bubble">
                  {m.message}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <form className="candidate-chat-input" onSubmit={handleSend}>
            <input 
              type="text" 
              placeholder="Type a message..." 
              value={text}
              onChange={e => setText(e.target.value)}
            />
            <button type="submit" disabled={!text.trim()} aria-label="Send chat message">
              <Send size={16} />
            </button>
          </form>
        </aside>
      )}
    </div>
  );
});

export default CandidateChat;
