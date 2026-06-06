import { useEffect, useRef, useCallback, useState } from 'react';
import api from '../services/api';

interface UseScreenCaptureOptions {
  /** The recruiter's project ID — used as the WebRTC channel ID */
  recruiterProjectId: string | null;
  /** Candidate's email — used as the channel sub-key */
  userEmail: string | null;
  /** Whether screen capture should be active */
  enabled: boolean;
  /** Callback for incoming chat messages */
  onChatMessage?: (text: string) => void;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
const WS_BASE = API_BASE.replace(/^http/, 'ws');

/**
 * useScreenCapture
 *
 * Starts screen capture when `enabled` becomes true.
 * - Asks the candidate to share their screen via getDisplayMedia
 * - Records chunks every 5 seconds and uploads them to the backend
 * - Sets up a WebRTC PeerConnection connected via WebSocket signaling relay
 *   so the recruiter can watch the live stream
 */
export function useScreenCapture({ recruiterProjectId, userEmail, enabled, onChatMessage }: UseScreenCaptureOptions) {
  const [isCapturing, setIsCapturing] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const chunkIndexRef = useRef(0);
  const isCleaningUp = useRef(false);
  const isRequestingCapture = useRef(false);

  const cleanup = useCallback(() => {
    isCleaningUp.current = true;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try { recorderRef.current.stop(); } catch {}
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsCapturing(false);
    isRequestingCapture.current = false;
    isCleaningUp.current = false;
  }, []);

  const uploadChunk = useCallback(async (blob: Blob) => {
    if (!recruiterProjectId || !userEmail) return;
    const chunkId = `chunk_${chunkIndexRef.current++}`;
    try {
      const formData = new FormData();
      formData.append('file', blob, `${chunkId}.webm`);
      await api.post(
        `/api/recruiter/recordings/upload?projectId=${recruiterProjectId}&userEmail=${encodeURIComponent(userEmail)}&chunkId=${chunkId}`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
    } catch (err) {
      console.warn('[ScreenCapture] Failed to upload chunk:', err);
    }
  }, [recruiterProjectId, userEmail]);

  const startCapture = useCallback(async () => {
    if (!recruiterProjectId || !userEmail) return;
    if (streamRef.current || isRequestingCapture.current) return; // already capturing or requesting

    isRequestingCapture.current = true;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { 
          frameRate: 15, 
          width: { ideal: 1280 }, 
          height: { ideal: 720 },
          displaySurface: 'monitor' as any
        },
        audio: false,
      });

      // Strict enforcement: Ensure the user actually picked an Entire Screen
      const track = stream.getVideoTracks()[0];
      const settings = track.getSettings();
      // displaySurface can be 'browser', 'window', or 'monitor'
      if (settings.displaySurface && settings.displaySurface !== 'monitor') {
        track.stop();
        alert('You MUST select "Entire Screen". Tabs or Windows are not allowed for this assessment.');
        setIsCapturing(false);
        isRequestingCapture.current = false;
        return;
      }

    } catch (err) {
      isRequestingCapture.current = false;
      console.warn('[ScreenCapture] User denied screen share or not supported:', err);
      setIsCapturing(false);
      return;
    }

    setIsCapturing(true);

    streamRef.current = stream;

    // ── MediaRecorder: chunk recording every 5s ──────────────────────────
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
      ? 'video/webm;codecs=vp8'
      : 'video/webm';

    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 500_000 });
    recorderRef.current = recorder;

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        uploadChunk(e.data);
      }
    };
    recorder.start(5000); // emit chunk every 5 seconds

    // ── WebRTC PeerConnection ─────────────────────────────────────────────
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    pcRef.current = pc;

    // Add screen track to peer connection
    stream.getTracks().forEach(track => pc.addTrack(track, stream));

    // Send ICE candidates to recruiter
    pc.onicecandidate = (event) => {
      if (event.candidate && wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'ice', candidate: event.candidate }));
      }
    };

    // ── WebSocket signaling connection ────────────────────────────────────
    const wsUrl = `${WS_BASE}/ws/screen/${recruiterProjectId}/${encodeURIComponent(userEmail)}?role=sender`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = async () => {
      console.log('[ScreenCapture] Signaling WS connected as sender');
      // Create and send the offer immediately so recruiter gets it when they connect
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        ws.send(JSON.stringify({ type: 'offer', sdp: offer.sdp }));
      } catch (err) {
        console.error('[ScreenCapture] Failed to create offer:', err);
      }
    };

    ws.onmessage = async (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'answer') {
          await pc.setRemoteDescription(new RTCSessionDescription({ type: 'answer', sdp: msg.sdp }));
        } else if (msg.type === 'ice') {
          if (msg.candidate) {
            await pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
          }
        } else if (msg.type === 'request_offer') {
          console.log('[ScreenCapture] Recruiter requested offer, performing ICE restart');
          try {
            const offer = await pc.createOffer({ iceRestart: true });
            await pc.setLocalDescription(offer);
            ws.send(JSON.stringify({ type: 'offer', sdp: offer.sdp }));
          } catch (err) {
            console.error('[ScreenCapture] Failed to restart offer:', err);
          }
        } else if (msg.type === 'chat') {
          if (onChatMessage) {
            onChatMessage(msg.text);
          }
        }
      } catch (err) {
        console.warn('[ScreenCapture] Error processing signaling message:', err);
      }
    };

    ws.onerror = (err) => console.warn('[ScreenCapture] WS error:', err);
    ws.onclose = () => console.log('[ScreenCapture] Signaling WS closed');

    // Send ICE candidates to the receiver via WS
    pc.onicecandidate = (event) => {
      if (event.candidate && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ice', candidate: event.candidate }));
      }
    };

    // Handle user stopping screen share via browser UI
    stream.getVideoTracks()[0].onended = () => {
      console.log('[ScreenCapture] User stopped screen share');
      cleanup();
    };
  }, [recruiterProjectId, userEmail, uploadChunk, cleanup]);

  useEffect(() => {
    if (enabled && recruiterProjectId && userEmail) {
      // Small delay to let the container get ready first
      const timer = setTimeout(() => { startCapture(); }, 2000);
      return () => clearTimeout(timer);
    }
    return () => {};
  }, [enabled, recruiterProjectId, userEmail, startCapture]);

  const sendChatMessage = useCallback((text: string) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'chat', text }));
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => { cleanup(); };
  }, [cleanup]);

  return { isCapturing, startCapture, sendChatMessage };
}
