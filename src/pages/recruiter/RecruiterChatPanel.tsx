import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, Check, XCircle } from 'lucide-react';
import { interviewChatService } from '../../services/chatService';
import type { InterviewChat } from '../../services/chatService';
import { useAuthStore } from '../../store/authStore';
import axios from 'axios';
import '../../components/chat/CandidateChat.css';

interface RecruiterChatPanelProps {
  projectId: string;
  candidateEmail: string;
  onClose: () => void;
}

const RecruiterChatPanel: React.FC<RecruiterChatPanelProps> = ({ projectId, candidateEmail, onClose }) => {
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load history
    interviewChatService.getChatHistory(projectId, candidateEmail)
      .then(history => setMessages(history))
      .catch(err => console.error('Failed to load chat history:', err));

    // Poll for new messages or WS
    const interval = setInterval(() => {
      interviewChatService.getChatHistory(projectId, candidateEmail)
        .then(history => setMessages(history))
        .catch(() => {});
    }, 5000);

    return () => clearInterval(interval);
  }, [projectId, candidateEmail]);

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

    setText('');
    setMessages(prev => [...prev, { ...newMsg, timestamp: new Date().toISOString() }]);
    
    try {
      await interviewChatService.saveMessage(newMsg);
    } catch (err) {
      console.error('Failed to save message:', err);
    }
  };

  const handleApproval = async (msgIndex: number, command: string, sessionId: string, approved: boolean) => {
    try {
      await axios.post(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'}/api/terminal/${sessionId}/approve-command?approved=${approved}`);
      
      // Update UI to remove buttons
      setMessages(prev => {
        const next = [...prev];
        next[msgIndex] = { ...next[msgIndex], handled: true };
        return next;
      });
    } catch (err) {
      console.error('Approval failed', err);
    }
  };

  return (
    <div style={{ position: 'fixed', bottom: 20, right: 20, width: 350, height: 500, backgroundColor: '#1e1e1e', borderRadius: 12, display: 'flex', flexDirection: 'column', boxShadow: '0 4px 20px rgba(0,0,0,0.5)', zIndex: 9999 }}>
      <div style={{ padding: 16, backgroundColor: '#252526', borderTopLeftRadius: 12, borderTopRightRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#fff' }}>
        <div style={{ fontWeight: 600 }}>Chat with {candidateEmail.split('@')[0]}</div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#cbd5e1', cursor: 'pointer' }}>
          <X size={18} />
        </button>
      </div>
      
      <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {messages.map((m, i) => (
          <div key={i} className={`chat-bubble-row ${m.sender === 'RECRUITER' ? 'candidate' : 'recruiter'}`}>
            <div className="chat-bubble">
              {m.message}
              
              {m.isCommandApproval && !m.handled && (
                <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                  <button onClick={() => handleApproval(i, m.command, m.sessionId, true)} style={{ flex: 1, padding: '6px', background: '#059669', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                    <Check size={14} /> Approve
                  </button>
                  <button onClick={() => handleApproval(i, m.command, m.sessionId, false)} style={{ flex: 1, padding: '6px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                    <XCircle size={14} /> Reject
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} style={{ padding: 16, backgroundColor: '#252526', borderBottomLeftRadius: 12, borderBottomRightRadius: 12, display: 'flex', gap: 8 }}>
        <input 
          type="text" 
          placeholder="Type a message..." 
          value={text}
          onChange={e => setText(e.target.value)}
          style={{ flex: 1, padding: '8px 12px', borderRadius: 20, border: 'none', backgroundColor: '#3c3c3c', color: '#fff' }}
        />
        <button type="submit" disabled={!text.trim()} style={{ background: '#3b82f6', border: 'none', width: 36, height: 36, borderRadius: '50%', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
          <Send size={16} />
        </button>
      </form>
    </div>
  );
};

export default RecruiterChatPanel;
