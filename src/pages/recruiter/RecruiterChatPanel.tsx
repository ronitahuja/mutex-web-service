import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  LoaderCircle,
  Send,
  X,
} from 'lucide-react';
import { interviewChatService } from '../../services/chatService';
import type { InterviewChat } from '../../services/chatService';
import { CommandApprovalPanel } from '../../components/CommandApprovalPanel';
import type { CommandApprovalRequest } from '../../services/terminalApprovalService';
import {
  readReloadDraft,
  useReloadDraft,
} from '../../hooks/useReloadDraft';
import '../../components/chat/CandidateChat.css';

interface RecruiterChatPanelProps {
  projectId: string;
  candidateEmail: string;
  onClose: () => void;
  commandApprovals: CommandApprovalRequest[];
  decidingSessionId: string | null;
  onCommandDecision: (sessionId: string, approved: boolean) => void;
}

const CHAT_PAGE_SIZE = 50;

function mergeMessages(
  current: InterviewChat[],
  incoming: InterviewChat[],
) {
  const merged = new Map<string, InterviewChat>();
  [...current, ...incoming].forEach(message => {
    const key = message.id
      || `${message.timestamp || ''}:${message.sender}:${message.message}`;
    merged.set(key, message);
  });
  return [...merged.values()].sort((left, right) => (
    (Date.parse(left.timestamp || '') || 0)
    - (Date.parse(right.timestamp || '') || 0)
  ));
}

const RecruiterChatPanel: React.FC<RecruiterChatPanelProps> = ({
  projectId,
  candidateEmail,
  onClose,
  commandApprovals,
  decidingSessionId,
  onCommandDecision,
}) => {
  const messageDraftKey = `mutex:recruiter-chat-draft:${projectId}:${candidateEmail}`;
  const [messages, setMessages] = useState<InterviewChat[]>([]);
  const [text, setText] = useState(() => readReloadDraft(
    messageDraftKey,
    '',
    7 * 24 * 60 * 60 * 1000,
  ));
  const clearMessageDraft = useReloadDraft(messageDraftKey, text, {
    maxAgeMs: 7 * 24 * 60 * 60 * 1000,
  });
  const [oldestLoadedPage, setOldestLoadedPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [olderLoading, setOlderLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const refreshLatest = useCallback(async (replace = false) => {
    const page = await interviewChatService.getChatHistory(
      projectId,
      candidateEmail,
      {
        page: 0,
        size: CHAT_PAGE_SIZE,
        sortBy: 'timestamp',
        sortDirection: 'desc',
      },
    );
    setMessages(current => (
      replace ? page.items : mergeMessages(current, page.items)
    ));
    setTotalPages(page.totalPages);
  }, [candidateEmail, projectId]);

  useEffect(() => {
    let cancelled = false;
    const initialLoadTimer = window.setTimeout(() => {
      void refreshLatest(true)
        .then(() => {
          if (!cancelled) setOldestLoadedPage(0);
        })
        .catch(err => console.error('Failed to load chat history:', err));
    }, 0);

    const interval = setInterval(() => {
      void refreshLatest()
        .catch(() => {});
    }, 5000);

    return () => {
      cancelled = true;
      window.clearTimeout(initialLoadTimer);
      clearInterval(interval);
    };
  }, [refreshLatest]);

  const loadOlderMessages = async () => {
    const nextPageNumber = oldestLoadedPage + 1;
    if (nextPageNumber >= totalPages || olderLoading) return;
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
      setMessages(current => mergeMessages(current, page.items));
      setOldestLoadedPage(nextPageNumber);
      setTotalPages(page.totalPages);
    } catch (error) {
      console.error('Failed to load older chat messages:', error);
    } finally {
      setOlderLoading(false);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    const newMsg: InterviewChat = {
      projectId,
      candidateEmail,
      sender: 'RECRUITER',
      message: text.trim(),
    };

    clearMessageDraft();
    setText('');
    const optimisticId = `recruiter-${Date.now()}`;
    setMessages(prev => [...prev, {
      ...newMsg,
      id: optimisticId,
      timestamp: new Date().toISOString(),
    }]);
    
    try {
      const saved = await interviewChatService.saveMessage(newMsg);
      setMessages(previous => previous.map(message => (
        message.id === optimisticId ? saved : message
      )));
    } catch (err) {
      console.error('Failed to save message:', err);
    }
  };

  return (
    <section
      className="recruiter-chat-panel"
      role="dialog"
      aria-modal="false"
      aria-labelledby="recruiter-chat-title"
    >
      <header className="recruiter-chat-header">
        <div id="recruiter-chat-title">Chat with {candidateEmail.split('@')[0]}</div>
        <button type="button" onClick={onClose} aria-label="Close recruiter chat">
          <X size={18} />
        </button>
      </header>
      
      {commandApprovals.length > 0 && (
        <div className="recruiter-chat-approvals">
          <CommandApprovalPanel
            requests={commandApprovals}
            decidingSessionId={decidingSessionId}
            onDecision={onCommandDecision}
            dark
          />
        </div>
      )}

      <div className="recruiter-chat-messages" aria-live="polite">
        {oldestLoadedPage + 1 < totalPages && (
          <button
            type="button"
            className="candidate-chat-load-older"
            onClick={() => void loadOlderMessages()}
            disabled={olderLoading}
          >
            {olderLoading && <LoaderCircle size={14} aria-hidden="true" />}
            {olderLoading ? 'Loading…' : 'Load older messages'}
          </button>
        )}
        {messages.map((m, i) => (
          <div key={m.id || `${m.timestamp}-${i}`} className={`chat-bubble-row ${m.sender === 'RECRUITER' ? 'candidate' : 'recruiter'}`}>
            <div className="chat-bubble">
              {m.message}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} className="recruiter-chat-input">
        <label className="sr-only" htmlFor="recruiter-chat-message">Message candidate</label>
        <input 
          id="recruiter-chat-message"
          type="text" 
          placeholder="Type a message..." 
          value={text}
          onChange={e => setText(e.target.value)}
        />
        <button type="submit" disabled={!text.trim()} aria-label="Send message">
          <Send size={16} />
        </button>
      </form>
    </section>
  );
};

export default RecruiterChatPanel;
