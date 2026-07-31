import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  X,
  Loader2,
  Radio,
  Film,
  VideoOff,
  Maximize2,
  Minimize2,
  Send,
} from 'lucide-react';
import { recruiterService } from '../services/recruiterService';
import { getApiErrorMessage } from '../utils/apiError';
import { CommandApprovalPanel } from './CommandApprovalPanel';
import type { CommandApprovalRequest } from '../services/terminalApprovalService';
import {
  forceTenantLogout,
  TENANT_INACTIVE_WS_CLOSE_CODE,
} from '../utils/tenantAccess';
import {
  readReloadDraft,
  useReloadDraft,
} from '../hooks/useReloadDraft';
import { useAuthStore } from '../store/authStore';
import { WS_BASE_URL } from '../services/apiConfig';

interface ScreenRecordingModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  candidateEmail: string;
  mode: 'live' | 'recording' | 'no-recording';
  commandApprovals: CommandApprovalRequest[];
  decidingSessionId: string | null;
  onCommandDecision: (sessionId: string, approved: boolean) => void;
}

import { interviewChatService } from '../services/chatService';
import type { InterviewChat } from '../services/chatService';

// ─── Live Stream Tab ──────────────────────────────────────────────────────────
const LiveStreamView: React.FC<{
  projectId: string;
  candidateEmail: string;
  isActive: boolean;
  commandApprovals: CommandApprovalRequest[];
  decidingSessionId: string | null;
  onCommandDecision: (sessionId: string, approved: boolean) => void;
}> = ({
  projectId,
  candidateEmail,
  isActive,
  commandApprovals,
  decidingSessionId,
  onCommandDecision,
}) => {
  const messageDraftKey = `mutex:recruiter-chat-draft:${projectId}:${candidateEmail}`;
  const videoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'connecting' | 'waiting' | 'streaming' | 'error'>('connecting');
  const [messages, setMessages] = useState<InterviewChat[]>([]);
  const [chatText, setChatText] = useState(() => readReloadDraft(
    messageDraftKey,
    '',
    7 * 24 * 60 * 60 * 1000,
  ));
  const clearMessageDraft = useReloadDraft(messageDraftKey, chatText, {
    maxAgeMs: 7 * 24 * 60 * 60 * 1000,
  });
  const [oldestLoadedPage, setOldestLoadedPage] = useState(0);
  const [chatTotalPages, setChatTotalPages] = useState(0);
  const [olderChatLoading, setOlderChatLoading] = useState(false);

  const cleanup = useCallback(() => {
    if (pcRef.current) {
      try {
        pcRef.current.close();
      } catch {
        // The peer may already be closed during concurrent cleanup.
      }
      pcRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // The socket may already be closed during concurrent cleanup.
      }
      wsRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isActive) return undefined;
    let cancelled = false;
    interviewChatService.getChatHistory(projectId, candidateEmail, {
      page: 0,
      size: 50,
      sortBy: 'timestamp',
      sortDirection: 'desc',
    })
      .then(page => {
        if (cancelled) return;
        setOldestLoadedPage(0);
        setMessages(page.items);
        setChatTotalPages(page.totalPages);
      })
      .catch(console.error);
    return () => {
      cancelled = true;
    };
  }, [isActive, projectId, candidateEmail]);

  const loadOlderChat = async () => {
    const nextPageNumber = oldestLoadedPage + 1;
    if (nextPageNumber >= chatTotalPages || olderChatLoading) return;
    setOlderChatLoading(true);
    try {
      const page = await interviewChatService.getChatHistory(
        projectId,
        candidateEmail,
        {
          page: nextPageNumber,
          size: 50,
          sortBy: 'timestamp',
          sortDirection: 'desc',
        },
      );
      setMessages(current => {
        const keys = new Set(current.map(message => (
          message.id
          || `${message.timestamp || ''}:${message.sender}:${message.message}`
        )));
        return [
          ...page.items.filter(message => !keys.has(
            message.id
            || `${message.timestamp || ''}:${message.sender}:${message.message}`,
          )),
          ...current,
        ];
      });
      setOldestLoadedPage(nextPageNumber);
      setChatTotalPages(page.totalPages);
    } catch (error) {
      console.error('Failed to load older chat messages:', error);
    } finally {
      setOlderChatLoading(false);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!isActive) { cleanup(); return; }

    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    pcRef.current = pc;

    // When we receive the candidate's video track, attach it to the video element
    pc.ontrack = (event) => {
      if (videoRef.current && event.streams[0]) {
        videoRef.current.srcObject = event.streams[0];
        videoRef.current.muted = true;
        void videoRef.current.play().catch(() => {
          setStatus('error');
        });
        setStatus('streaming');
      }
    };

    let stopped = false;
    let reconnectTimer: number | null = null;
    let signalingChain = Promise.resolve();
    const pendingRemoteIceCandidates: RTCIceCandidateInit[] = [];
    const addOrQueueRemoteIceCandidate = async (
      candidate: RTCIceCandidateInit,
    ) => {
      if (!pc.remoteDescription) {
        pendingRemoteIceCandidates.push(candidate);
        return;
      }
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    };
    const flushRemoteIceCandidates = async () => {
      while (pendingRemoteIceCandidates.length > 0) {
        const candidate = pendingRemoteIceCandidates.shift();
        if (candidate) {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        }
      }
    };

    pc.onicecandidate = (event) => {
      const currentSocket = wsRef.current;
      if (
        event.candidate
        && currentSocket?.readyState === WebSocket.OPEN
      ) {
        currentSocket.send(JSON.stringify({
          type: 'ice',
          candidate: event.candidate,
        }));
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setStatus('streaming');
      } else if (
        pc.connectionState === 'failed'
        || pc.connectionState === 'disconnected'
      ) {
        setStatus('waiting');
        const currentSocket = wsRef.current;
        if (currentSocket?.readyState === WebSocket.OPEN) {
          currentSocket.send(JSON.stringify({ type: 'request_offer' }));
        }
      }
    };

    const connectReceiver = () => {
      if (stopped) return;
      const token = useAuthStore.getState().token;
      const wsUrl = `${WS_BASE_URL}/ws/screen/${projectId}/${encodeURIComponent(candidateEmail)}?role=receiver${
        token ? `&token=${encodeURIComponent(token)}` : ''
      }`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (reconnectTimer !== null) {
          window.clearTimeout(reconnectTimer);
          reconnectTimer = null;
        }
        setStatus('waiting');
        console.log('[LiveStream] Recruiter connected to signaling WS');
        ws.send(JSON.stringify({ type: 'request_offer' }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          signalingChain = signalingChain.then(async () => {
            if (msg.type === 'offer') {
              await pc.setRemoteDescription(new RTCSessionDescription({
                type: 'offer',
                sdp: msg.sdp,
              }));
              await flushRemoteIceCandidates();
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              ws.send(JSON.stringify({ type: 'answer', sdp: answer.sdp }));
            } else if (msg.type === 'ice' && msg.candidate) {
              await addOrQueueRemoteIceCandidate(msg.candidate);
            } else if (msg.type === 'chat') {
              setMessages(prev => [...prev, {
                projectId: projectId,
                candidateEmail,
                sender: 'CANDIDATE',
                message: msg.text,
                timestamp: new Date().toISOString()
              }]);
            }
          }).catch(err => {
            console.warn('[LiveStream] Error processing message:', err);
          });
        } catch (err) {
          console.warn('[LiveStream] Error processing message:', err);
        }
      };

      ws.onerror = () => setStatus('error');
      ws.onclose = (event) => {
        if (wsRef.current === ws) {
          wsRef.current = null;
        }
        if (event.code === TENANT_INACTIVE_WS_CLOSE_CODE) {
          forceTenantLogout(event.reason);
          return;
        }
        if (stopped || reconnectTimer !== null) return;
        setStatus('connecting');
        reconnectTimer = window.setTimeout(() => {
          reconnectTimer = null;
          connectReceiver();
        }, 2_000);
      };
    };

    connectReceiver();

    return () => {
      stopped = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      cleanup();
    };
  }, [isActive, projectId, candidateEmail, cleanup]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;

    const newMsg: InterviewChat = {
      projectId: projectId,
      candidateEmail,
      sender: 'RECRUITER',
      message: chatText.trim()
    };

    clearMessageDraft();
    setChatText('');
    const optimisticId = `live-recruiter-${Date.now()}`;
    setMessages(prev => [...prev, {
      ...newMsg,
      id: optimisticId,
      timestamp: new Date().toISOString(),
    }]);

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'chat', text: newMsg.message }));
    }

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
    <div className="screen-monitor-live-layout">
      {/* Left: Video */}
      <div className="screen-monitor-video-pane">
      {status === 'connecting' && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, color: '#9ca3af' }}>
          <Loader2 size={40} style={{ animation: 'spin 1s linear infinite', color: '#f97316' }} />
          <p>Connecting to signaling server...</p>
        </div>
      )}

      {status === 'waiting' && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, color: '#9ca3af', textAlign: 'center', padding: '0 24px' }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#1f2937', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Radio size={28} style={{ color: '#f97316' }} />
          </div>
          <p style={{ fontSize: 16, fontWeight: 600, color: '#d1d5db' }}>Waiting for candidate to share screen...</p>
          <p style={{ fontSize: 13, color: '#6b7280' }}>The live stream will appear automatically once the candidate opens their workspace.</p>
        </div>
      )}

      {status === 'error' && (
        <div style={{ color: '#ef4444', textAlign: 'center', padding: '0 24px' }}>
          <p style={{ fontSize: 16, fontWeight: 600 }}>Connection error</p>
          <p style={{ fontSize: 13, marginTop: 4 }}>Could not connect to signaling server.</p>
        </div>
      )}

      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          display: status === 'streaming' ? 'block' : 'none',
        }}
      />

      {status === 'streaming' && (
        <div style={{
          position: 'absolute',
          top: 12,
          right: 12,
          background: 'rgba(239,68,68,0.9)',
          color: '#fff',
          borderRadius: 20,
          padding: '4px 12px',
          fontSize: 12,
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#fff', animation: 'pulse 1s infinite' }} />
          LIVE
        </div>
        )}
      </div>

      {/* Right: Chat Panel */}
      <div className="screen-monitor-chat-panel">
        <div className="screen-monitor-chat-panel__title">
          Live Chat
        </div>

        {commandApprovals.length > 0 && (
          <div className="screen-monitor-chat-panel__approvals">
            <CommandApprovalPanel
              requests={commandApprovals}
              decidingSessionId={decidingSessionId}
              onDecision={onCommandDecision}
              dark
            />
          </div>
        )}

        <div className="screen-monitor-chat-panel__messages">
          {oldestLoadedPage + 1 < chatTotalPages && (
            <button
              type="button"
              className="candidate-chat-load-older"
              onClick={() => void loadOlderChat()}
              disabled={olderChatLoading}
            >
              {olderChatLoading ? 'Loading…' : 'Load older messages'}
            </button>
          )}
          {messages.map((m, i) => (
            <div key={i} style={{ display: 'flex', width: '100%', justifyContent: m.sender === 'RECRUITER' ? 'flex-end' : 'flex-start' }}>
              <div style={{ 
                maxWidth: '85%', padding: '8px 12px', borderRadius: 12, fontSize: 13, color: '#fff', wordWrap: 'break-word',
                backgroundColor: m.sender === 'RECRUITER' ? '#0a66c2' : '#374151',
                borderBottomRightRadius: m.sender === 'RECRUITER' ? 2 : 12,
                borderBottomLeftRadius: m.sender === 'CANDIDATE' ? 2 : 12,
              }}>
                {m.message}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSendChat} className="screen-monitor-chat-panel__form">
          <input 
            type="text" 
            placeholder="Type a message..." 
            value={chatText} 
            onChange={e => setChatText(e.target.value)}
          />
          <button
            type="submit"
            disabled={!chatText.trim()}
            aria-label="Send chat message"
            title="Send message"
          >
            <Send size={15} />
          </button>
        </form>
      </div>
    </div>
  );
};

// ─── Completed Recording ─────────────────────────────────────────────────────
const RecordingView: React.FC<{ projectId: string; candidateEmail: string }> = ({
  projectId,
  candidateEmail,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let completeVideoUrl: string | null = null;

    const loadCompleteRecording = async () => {
      setLoading(true);
      setError(null);
      setVideoUrl(null);
      try {
        const data = await recruiterService.getRecording(projectId, candidateEmail);
        if (data.status !== 'COMPLETED') {
          if (!cancelled) {
            setError('The completed recording will be available after the candidate submits.');
          }
          return;
        }
        if (!data.id || !data.storageKey || !data.totalSizeBytes) {
          if (!cancelled) setError('No completed recording is available for this candidate.');
          return;
        }

        const completeRecording = await recruiterService.downloadRecording(data.id);
        if (cancelled) return;

        completeVideoUrl = URL.createObjectURL(completeRecording);
        setVideoUrl(completeVideoUrl);
      } catch (error: unknown) {
        if (!cancelled) {
          setError(getApiErrorMessage(error, 'Failed to load the completed recording.'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadCompleteRecording();
    return () => {
      cancelled = true;
      if (completeVideoUrl) URL.revokeObjectURL(completeVideoUrl);
    };
  }, [projectId, candidateEmail]);

  return (
    <div style={{
      height: '100%',
      background: '#000',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, color: '#9ca3af' }}>
          <Loader2 size={40} style={{ animation: 'spin 1s linear infinite', color: '#f97316' }} />
          <p>Preparing complete recording...</p>
        </div>
      )}

      {error && !loading && (
        <div style={{ background: '#1f2937', border: '1px solid #374151', color: '#d1d5db', padding: 24, borderRadius: 12, textAlign: 'center', maxWidth: 380 }}>
          <Film size={32} style={{ color: '#6b7280', marginBottom: 12 }} />
          <p style={{ fontSize: 15 }}>{error}</p>
        </div>
      )}

      {!loading && !error && videoUrl && (
        <video
          src={videoUrl}
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          controls
          autoPlay
        />
      )}
    </div>
  );
};

// ─── Main Modal ───────────────────────────────────────────────────────────────
export const ScreenRecordingModal: React.FC<ScreenRecordingModalProps> = ({
  isOpen,
  onClose,
  projectId,
  candidateEmail,
  mode,
  commandApprovals,
  decidingSessionId,
  onCommandDecision,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const isFullscreenView = isExpanded || isNativeFullscreen;

  const handleClose = useCallback(() => {
    if (document.fullscreenElement === dialogRef.current) {
      void document.exitFullscreen();
    }
    setIsExpanded(false);
    setIsNativeFullscreen(false);
    onClose();
  }, [onClose]);

  const toggleFullscreen = useCallback(async () => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (document.fullscreenElement === dialog) {
      await document.exitFullscreen();
      return;
    }

    if (dialog.requestFullscreen) {
      try {
        await dialog.requestFullscreen();
        setIsExpanded(true);
        return;
      } catch {
        // Fall back to the viewport-filling application layout.
      }
    }

    setIsExpanded(current => !current);
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const fullscreen = document.fullscreenElement === dialogRef.current;
      setIsNativeFullscreen(fullscreen);
      if (!fullscreen && document.fullscreenElement === null) {
        setIsExpanded(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener(
      'fullscreenchange',
      handleFullscreenChange,
    );
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (isFullscreenView) {
        setIsExpanded(false);
      } else {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleClose, isFullscreenView, isOpen]);

  if (!isOpen) return null;

  const title = mode === 'live'
    ? 'Live Candidate Monitor'
    : mode === 'recording'
      ? 'Candidate Recording'
      : 'No Recording Available';
  const badgeLabel = mode === 'live'
    ? 'LIVE'
    : mode === 'recording'
      ? 'RECORDING'
      : 'NO RECORDING';

  return (
    <div className={`screen-monitor-overlay${isFullscreenView ? ' screen-monitor-overlay--expanded' : ''}`}>
      <div
        ref={dialogRef}
        className="screen-monitor-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="screen-monitor-title"
      >
        {/* ── Header ── */}
        <div className="screen-monitor-header">
          <div>
            <h2 id="screen-monitor-title" style={{ fontSize: 18, fontWeight: 700, color: '#f9fafb', margin: 0 }}>
              {title}
            </h2>
            <p style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>{candidateEmail}</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 10px',
              borderRadius: 999,
              background: mode === 'live' ? '#7f1d1d' : '#1f2937',
              color: mode === 'live' ? '#fecaca' : '#d1d5db',
              fontSize: 12,
              fontWeight: 700,
            }}>
              {mode === 'live'
                ? <Radio size={13} />
                : mode === 'recording'
                  ? <Film size={13} />
                  : <VideoOff size={13} />}
              {badgeLabel}
            </span>

            {mode === 'live' && (
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label={isFullscreenView ? 'Exit full screen candidate monitor' : 'Open full screen candidate monitor'}
                title={isFullscreenView ? 'Exit full screen' : 'Full screen live video, chat, and approvals'}
                className="screen-monitor-fullscreen-button"
              >
                {isFullscreenView ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
                <span>{isFullscreenView ? 'Exit full screen' : 'Full screen'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close candidate monitor"
              className="screen-monitor-icon-button"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* ── Content ── */}
        <div className="screen-monitor-content">
          {mode === 'live' ? (
            <LiveStreamView
              projectId={projectId}
              candidateEmail={candidateEmail}
              isActive
              commandApprovals={commandApprovals}
              decidingSessionId={decidingSessionId}
              onCommandDecision={onCommandDecision}
            />
          ) : mode === 'recording' ? (
            <RecordingView
              projectId={projectId}
              candidateEmail={candidateEmail}
            />
          ) : (
            <div style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              background: '#0d0d0d',
              color: '#d1d5db',
              textAlign: 'center',
              padding: 24,
            }}>
              <VideoOff size={40} style={{ color: '#6b7280' }} />
              <p style={{ fontSize: 16, fontWeight: 600 }}>
                No completed recording is available
              </p>
              <p style={{ maxWidth: 420, color: '#9ca3af', fontSize: 13 }}>
                This candidate session has ended without a playable screen recording.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
