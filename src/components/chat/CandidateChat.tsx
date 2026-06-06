import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';
import { interviewChatService } from '../../services/chatService';
import type { InterviewChat } from '../../services/chatService';
import './CandidateChat.css';

interface CandidateChatProps {
  templateId: string;
  candidateEmail: string;
  onSendMessage: (text: string) => void;
  incomingMessage?: string | null;
}

const CandidateChat: React.FC<CandidateChatProps> = ({ templateId, candidateEmail, onSendMessage, incomingMessage }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<InterviewChat[]>([]);
  const [text, setText] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load history
    interviewChatService.getChatHistory(templateId, candidateEmail)
      .then(history => setMessages(history))
      .catch(err => console.error('Failed to load chat history:', err));
  }, [templateId, candidateEmail]);

  useEffect(() => {
    if (incomingMessage) {
      setMessages(prev => [...prev, {
        templateId,
        candidateEmail,
        sender: 'RECRUITER',
        message: incomingMessage,
        timestamp: new Date().toISOString()
      }]);
      if (!isOpen) {
        setUnreadCount(c => c + 1);
      }
    }
  }, [incomingMessage, templateId, candidateEmail]);

  useEffect(() => {
    if (isOpen) {
      setUnreadCount(0);
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    const newMsg: InterviewChat = {
      templateId,
      candidateEmail,
      sender: 'CANDIDATE',
      message: text.trim(),
    };

    setText('');
    setMessages(prev => [...prev, { ...newMsg, timestamp: new Date().toISOString() }]);
    
    // Send via WS
    onSendMessage(newMsg.message);
    
    // Save to DB
    try {
      await interviewChatService.saveMessage(newMsg);
    } catch (err) {
      console.error('Failed to save message:', err);
    }
  };

  return (
    <div className="candidate-chat-wrapper">
      {!isOpen && (
        <button className="candidate-chat-btn" onClick={() => setIsOpen(true)}>
          <MessageCircle size={24} color="white" />
          {unreadCount > 0 && <span className="candidate-chat-badge">{unreadCount}</span>}
        </button>
      )}

      {isOpen && (
        <div className="candidate-chat-window">
          <div className="candidate-chat-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div className="recruiter-avatar">R</div>
              <span style={{ fontWeight: 600, fontSize: 14, color: 'white' }}>Recruiter</span>
            </div>
            <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', color: '#cbd5e1', cursor: 'pointer' }}>
              <X size={18} />
            </button>
          </div>
          
          <div className="candidate-chat-messages">
            {messages.map((m, i) => (
              <div key={i} className={`chat-bubble-row ${m.sender === 'CANDIDATE' ? 'candidate' : 'recruiter'}`}>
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
            <button type="submit" disabled={!text.trim()}>
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default CandidateChat;
