import React, { useEffect, useState, useRef, useCallback } from 'react';
import { X, Loader2, SkipBack, SkipForward, Radio, Film } from 'lucide-react';
import { recruiterService } from '../services/recruiterService';

interface ScreenRecordingModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  candidateEmail: string;
}

interface Chunk {
  recordingS3Key: string;
  startTimeMs?: number;
  endTimeMs?: number;
  uploadStatus?: string;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
const WS_BASE = API_BASE.replace(/^http/, 'ws');

import { interviewChatService } from '../services/chatService';
import type { InterviewChat } from '../services/chatService';

// ─── Live Stream Tab ──────────────────────────────────────────────────────────
const LiveStreamView: React.FC<{ projectId: string; candidateEmail: string; isActive: boolean }> = ({
  projectId,
  candidateEmail,
  isActive,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'connecting' | 'waiting' | 'streaming' | 'error'>('connecting');
  const [messages, setMessages] = useState<InterviewChat[]>([]);
  const [chatText, setChatText] = useState('');

  const cleanup = useCallback(() => {
    if (pcRef.current) { try { pcRef.current.close(); } catch {} pcRef.current = null; }
    if (wsRef.current) { try { wsRef.current.close(); } catch {} wsRef.current = null; }
  }, []);

  useEffect(() => {
    if (isActive) {
      interviewChatService.getChatHistory(projectId, candidateEmail)
        .then(setMessages)
        .catch(console.error);
    }
  }, [isActive, projectId, candidateEmail]);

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
        setStatus('streaming');
      }
    };

    const wsUrl = `${WS_BASE}/ws/screen/${projectId}/${encodeURIComponent(candidateEmail)}?role=receiver`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus('waiting');
      console.log('[LiveStream] Recruiter connected to signaling WS');
      ws.send(JSON.stringify({ type: 'request_offer' }));
    };

    ws.onmessage = async (event) => {
      try {
        const msg = JSON.parse(event.data);

        if (msg.type === 'offer') {
          // Received SDP offer from candidate — send back answer
          await pc.setRemoteDescription(new RTCSessionDescription({ type: 'offer', sdp: msg.sdp }));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          ws.send(JSON.stringify({ type: 'answer', sdp: answer.sdp }));
        } else if (msg.type === 'ice') {
          if (msg.candidate) {
            await pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
          }
        } else if (msg.type === 'chat') {
          setMessages(prev => [...prev, {
            projectId: projectId,
            candidateEmail,
            sender: 'CANDIDATE',
            message: msg.text,
            timestamp: new Date().toISOString()
          }]);
        }
      } catch (err) {
        console.warn('[LiveStream] Error processing message:', err);
      }
    };

    ws.onerror = () => setStatus('error');
    ws.onclose = () => {
      if (status === 'streaming') setStatus('waiting');
    };

    // Send ICE candidates to the sender via WS
    pc.onicecandidate = (event) => {
      if (event.candidate && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ice', candidate: event.candidate }));
      }
    };

    return () => cleanup();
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

    setChatText('');
    setMessages(prev => [...prev, { ...newMsg, timestamp: new Date().toISOString() }]);

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'chat', text: newMsg.message }));
    }

    try {
      await interviewChatService.saveMessage(newMsg);
    } catch (err) {
      console.error('Failed to save message:', err);
    }
  };

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', background: '#0d0d0d', overflow: 'hidden' }}>
      {/* Left: Video */}
      <div style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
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
      <div style={{ width: 320, background: '#111827', borderLeft: '1px solid #374151', display: 'flex', flexDirection: 'column' }}>
        <div style={{ height: 52, minHeight: 52, borderBottom: '1px solid #374151', display: 'flex', alignItems: 'center', padding: '0 16px', fontWeight: 600, color: '#f3f4f6' }}>
          Live Chat
        </div>
        
        <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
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

        <form onSubmit={handleSendChat} style={{ display: 'flex', padding: 12, borderTop: '1px solid #374151', background: '#1f2937', gap: 8 }}>
          <input 
            type="text" 
            placeholder="Type a message..." 
            value={chatText} 
            onChange={e => setChatText(e.target.value)}
            style={{ flex: 1, background: '#374151', border: '1px solid #4b5563', borderRadius: 20, padding: '8px 14px', color: '#fff', fontSize: 13, outline: 'none' }}
          />
        </form>
      </div>
    </div>
  );
};

// ─── Recordings Tab ───────────────────────────────────────────────────────────
const RecordingsView: React.FC<{ projectId: string; candidateEmail: string; isActive: boolean }> = ({
  projectId,
  candidateEmail,
  isActive,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chunks, setChunks] = useState<Chunk[]>([]);
  const [currentChunkIdx, setCurrentChunkIdx] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (isActive) {
      loadRecordingInfo();
    } else {
      setChunks([]);
      setVideoUrl(null);
      setCurrentChunkIdx(0);
      setLoading(true);
      setError(null);
    }
  }, [isActive, projectId, candidateEmail]);

  const loadRecordingInfo = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await recruiterService.getRecording(projectId, candidateEmail);
      if (!data || !data.s3ChunkKeys || data.s3ChunkKeys.length === 0) {
        setError('No recording available for this candidate yet.');
        return;
      }

      // Build chunk array from flat s3Keys list
      const sortedChunks: Chunk[] = (data.s3ChunkKeys as string[]).map((key: string) => ({ recordingS3Key: key }));

      if (sortedChunks.length === 0) {
        setError('No completed recordings yet.');
        return;
      }

      setChunks(sortedChunks);
      setCurrentChunkIdx(0);
      await loadVideoChunkUrl(sortedChunks[0].recordingS3Key);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load recording information.');
    } finally {
      setLoading(false);
    }
  };

  const loadVideoChunkUrl = async (recordingS3Key: string) => {
    try {
      const result = await recruiterService.getViewUrl(recordingS3Key);
      // Full URL: prepend API_BASE if relative
      const fullUrl = result.startsWith('http') ? result : `${API_BASE}${result}`;
      setVideoUrl(fullUrl);
    } catch (err) {
      setError('Failed to fetch video chunk.');
    }
  };

  const handleVideoEnded = () => {
    if (currentChunkIdx < chunks.length - 1) {
      const nextIdx = currentChunkIdx + 1;
      setCurrentChunkIdx(nextIdx);
      loadVideoChunkUrl(chunks[nextIdx].recordingS3Key);
    }
  };

  const handleNextChunk = () => {
    if (currentChunkIdx < chunks.length - 1) {
      const nextIdx = currentChunkIdx + 1;
      setCurrentChunkIdx(nextIdx);
      loadVideoChunkUrl(chunks[nextIdx].recordingS3Key);
    }
  };

  const handlePrevChunk = () => {
    if (currentChunkIdx > 0) {
      const prevIdx = currentChunkIdx - 1;
      setCurrentChunkIdx(prevIdx);
      loadVideoChunkUrl(chunks[prevIdx].recordingS3Key);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#000' }}>
      <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, color: '#9ca3af' }}>
            <Loader2 size={40} style={{ animation: 'spin 1s linear infinite', color: '#f97316' }} />
            <p>Loading recording...</p>
          </div>
        )}

        {error && !loading && (
          <div style={{ background: '#1f2937', border: '1px solid #374151', color: '#d1d5db', padding: 24, borderRadius: 12, textAlign: 'center', maxWidth: 360 }}>
            <Film size={32} style={{ color: '#6b7280', marginBottom: 12 }} />
            <p style={{ fontSize: 15 }}>{error}</p>
          </div>
        )}

        {!loading && !error && videoUrl && (
          <video
            ref={videoRef}
            src={videoUrl}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            controls
            autoPlay
            onEnded={handleVideoEnded}
          />
        )}
      </div>

      {!loading && !error && chunks.length > 0 && (
        <div style={{ padding: '12px 24px', background: '#111827', borderTop: '1px solid #1f2937', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 13, color: '#6b7280' }}>
            Chunk {currentChunkIdx + 1} of {chunks.length}
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button
              onClick={handlePrevChunk}
              disabled={currentChunkIdx === 0}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 6, border: '1px solid #374151', background: 'transparent', color: '#d1d5db', cursor: 'pointer', fontSize: 13, opacity: currentChunkIdx === 0 ? 0.4 : 1 }}
            >
              <SkipBack size={16} /> Previous
            </button>
            <button
              onClick={handleNextChunk}
              disabled={currentChunkIdx === chunks.length - 1}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 6, border: '1px solid #374151', background: 'transparent', color: '#d1d5db', cursor: 'pointer', fontSize: 13, opacity: currentChunkIdx === chunks.length - 1 ? 0.4 : 1 }}
            >
              Next <SkipForward size={16} />
            </button>
          </div>
        </div>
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
}) => {
  const [activeTab, setActiveTab] = useState<'live' | 'recordings'>('live');

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 50,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 16, background: 'rgba(0,0,0,0.85)',
    }}>
      <div style={{
        background: '#111827',
        borderRadius: 16,
        boxShadow: '0 25px 60px rgba(0,0,0,0.7)',
        width: '100%',
        maxWidth: 900,
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        border: '1px solid #1f2937',
      }}>
        {/* ── Header ── */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid #1f2937',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#0f172a',
        }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#f9fafb', margin: 0 }}>Candidate Monitor</h2>
            <p style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>{candidateEmail}</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* Tabs */}
            <div style={{ display: 'flex', gap: 2, background: '#1f2937', borderRadius: 8, padding: 3 }}>
              <button
                onClick={() => setActiveTab('live')}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '6px 14px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600,
                  background: activeTab === 'live' ? '#ef4444' : 'transparent',
                  color: activeTab === 'live' ? '#fff' : '#9ca3af',
                  transition: 'all 0.15s',
                }}
              >
                <Radio size={14} /> Live
              </button>
              <button
                onClick={() => setActiveTab('recordings')}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '6px 14px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600,
                  background: activeTab === 'recordings' ? '#374151' : 'transparent',
                  color: activeTab === 'recordings' ? '#f9fafb' : '#9ca3af',
                  transition: 'all 0.15s',
                }}
              >
                <Film size={14} /> Recordings
              </button>
            </div>

            <button
              onClick={onClose}
              style={{ background: '#1f2937', border: 'none', cursor: 'pointer', color: '#9ca3af', width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* ── Content ── */}
        <div style={{ flex: 1, minHeight: 400, overflow: 'hidden', position: 'relative' }}>
          <div style={{ width: '100%', height: '100%', display: activeTab === 'live' ? 'block' : 'none' }}>
            <LiveStreamView
              projectId={projectId}
              candidateEmail={candidateEmail}
              isActive={isOpen && activeTab === 'live'}
            />
          </div>
          <div style={{ width: '100%', height: '100%', display: activeTab === 'recordings' ? 'flex' : 'none', flexDirection: 'column' }}>
            <RecordingsView
              projectId={projectId}
              candidateEmail={candidateEmail}
              isActive={isOpen && activeTab === 'recordings'}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
