import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, Plus, RotateCcw, X } from 'lucide-react';
import { aiService } from '../../../services/aiService';
import type { ChatMessage, LlmOptionPublic } from '../../../types';

interface AiChatProps {
  projectId: string;
  llmOptions?: LlmOptionPublic[];
  onClose?: () => void;
}

export const AiChat: React.FC<AiChatProps> = ({ projectId, llmOptions, onClose }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: "Hello! I'm your AI assistant. Ask me anything about the problem, debugging, or code concepts.",
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionCount, setSessionCount] = useState(1);
  const [selectedLlmId, setSelectedLlmId] = useState<string>('');

  useEffect(() => {
    if (llmOptions && llmOptions.length > 0 && !selectedLlmId) {
      setSelectedLlmId(llmOptions[0].id);
    }
  }, [llmOptions]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const aiMessage = await aiService.sendMessage(projectId, userMessage.content, selectedLlmId);
      setMessages((prev) => [...prev, aiMessage]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Sorry, I encountered an error. Please try again.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleNewSession = () => {
    setSessionCount((c) => c + 1);
    setMessages([
      {
        role: 'assistant',
        content: "Hello! I'm your AI assistant. Ask me anything about the problem, debugging, or code concepts.",
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  return (
    <div className="copilot-panel">
      {/* Header */}
      <div className="copilot-header">
        <div className="copilot-header-left">
          <span className="copilot-dot" />
          <span className="copilot-title">AI Assistant</span>
          <span className="copilot-session-badge">#{sessionCount}</span>
            {llmOptions && llmOptions.length > 0 && (
              <select 
                style={{ marginLeft: '10px', fontSize: '11px', padding: '2px 6px', borderRadius: '4px', background: '#374151', color: '#fff', border: '1px solid #4b5563' }} 
                value={selectedLlmId} 
                onChange={e => setSelectedLlmId(e.target.value)}
              >
                {llmOptions.map(opt => (
                  <option key={opt.id} value={opt.id}>{opt.provider} ({opt.model})</option>
                ))}
              </select>
            )}
        </div>
        <div className="copilot-header-actions">
          <button className="copilot-icon-btn" title="New session" onClick={handleNewSession}>
            <Plus size={14} />
          </button>
          <button className="copilot-icon-btn" title="Clear chat" onClick={handleNewSession}>
            <RotateCcw size={14} />
          </button>
          {onClose && (
            <button className="copilot-icon-btn" title="Close AI Chat" onClick={onClose}>
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="copilot-messages">
        {messages.map((msg, idx) => (
          <div key={idx} className={`copilot-msg copilot-msg--${msg.role}`}>
            {msg.role === 'assistant' && (
              <div className="copilot-bot-avatar">
                <Bot size={14} />
              </div>
            )}
            <div className={`copilot-bubble copilot-bubble--${msg.role}`}>
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="copilot-msg copilot-msg--assistant">
            <div className="copilot-bot-avatar">
              <Bot size={14} />
            </div>
            <div className="copilot-bubble copilot-bubble--assistant copilot-typing">
              <span className="copilot-dot-bounce" style={{ animationDelay: '0ms' }} />
              <span className="copilot-dot-bounce" style={{ animationDelay: '160ms' }} />
              <span className="copilot-dot-bounce" style={{ animationDelay: '320ms' }} />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="copilot-input-area">
        <div className="copilot-input-wrap">
          <textarea
            ref={inputRef}
            className="copilot-textarea"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question… (Enter to send)"
            rows={2}
            disabled={loading}
          />
          <button
            className="copilot-send-btn"
            onClick={handleSend}
            disabled={!input.trim() || loading}
            title="Send (Enter)"
          >
            <Send size={15} />
          </button>
        </div>
        <p className="copilot-input-hint">Shift+Enter for new line</p>
      </div>
    </div>
  );
};



