import { useEffect, useRef, useCallback, useState } from 'react';
import api from '../services/api';
import {
  forceTenantLogout,
  TENANT_INACTIVE_WS_CLOSE_CODE,
} from '../utils/tenantAccess';
import { useAuthStore } from '../store/authStore';
import { WS_BASE_URL } from '../services/apiConfig';

interface UseScreenCaptureOptions {
  /** The candidate attempt ID — the recording belongs to this exact session. */
  projectSessionId: string | null;
  /** The recruiter's project ID — used as the WebRTC channel ID */
  projectId: string | null;
  /** Candidate's email — used as the channel sub-key */
  userEmail: string | null;
  /** Whether an active capture is allowed to continue */
  enabled: boolean;
  /** Callback for incoming chat messages */
  onChatMessage?: (text: string) => void;
}

/**
 * useScreenCapture
 *
 * Screen capture starts only from an explicit call to `startCapture`.
 * - Asks the candidate to share their screen via getDisplayMedia
 * - Streams ordered segments into one backend video object
 * - Sets up a WebRTC PeerConnection connected via WebSocket signaling relay
 *   so the recruiter can watch the live stream
 */
export function useScreenCapture({
  projectSessionId,
  projectId,
  userEmail,
  enabled,
  onChatMessage,
}: UseScreenCaptureOptions) {
  const [isCapturing, setIsCapturing] = useState(false);
  const [isCaptureRequestPending, setIsCaptureRequestPending] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const wsReconnectTimerRef = useRef<number | null>(null);
  const partIndexRef = useRef(0);
  const uploadChainRef = useRef<Promise<void>>(Promise.resolve());
  const hasUploadedSegmentRef = useRef(false);
  const finalizePromiseRef = useRef<Promise<void> | null>(null);
  const isRequestingCapture = useRef(false);
  const onChatMessageRef = useRef(onChatMessage);

  useEffect(() => {
    onChatMessageRef.current = onChatMessage;
  }, [onChatMessage]);

  const closeCaptureConnections = useCallback(() => {
    if (wsReconnectTimerRef.current !== null) {
      window.clearTimeout(wsReconnectTimerRef.current);
      wsReconnectTimerRef.current = null;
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
  }, []);

  const uploadSegment = useCallback(async (blob: Blob, partIndex: number) => {
    if (!projectSessionId || !projectId || !userEmail) return false;
    try {
      const formData = new FormData();
      formData.append('file', blob, `segment-${partIndex}.webm`);
      await api.post(
        `/api/recruiter/recordings/upload?projectId=${projectId}&projectSessionId=${projectSessionId}&candidateEmail=${encodeURIComponent(userEmail)}&partIndex=${partIndex}`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      return true;
    } catch (err) {
      console.warn('[ScreenCapture] Failed to append recording segment:', err);
      return false;
    }
  }, [projectSessionId, projectId, userEmail]);

  const queueSegmentUpload = useCallback((blob: Blob) => {
    const partIndex = partIndexRef.current++;
    uploadChainRef.current = uploadChainRef.current
      .then(async () => {
        if (await uploadSegment(blob, partIndex)) {
          hasUploadedSegmentRef.current = true;
        }
      })
      .catch(error => {
        console.warn('[ScreenCapture] Recording upload queue failed:', error);
      });
  }, [uploadSegment]);

  const stopCapture = useCallback(async () => {
    if (finalizePromiseRef.current) {
      return finalizePromiseRef.current;
    }

    const finalization = (async () => {
      isRequestingCapture.current = true;
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        await new Promise<void>(resolve => {
          recorder.addEventListener('stop', () => resolve(), { once: true });
          try {
            recorder.stop();
          } catch {
            resolve();
          }
        });
      }

      recorderRef.current = null;
      closeCaptureConnections();
      setIsCapturing(false);

      await uploadChainRef.current;

      if (
        hasUploadedSegmentRef.current
        && projectSessionId
        && projectId
        && userEmail
      ) {
        try {
          await api.post(
            `/api/recruiter/recordings/complete?projectId=${projectId}&projectSessionId=${projectSessionId}&candidateEmail=${encodeURIComponent(userEmail)}`,
          );
        } catch (error) {
          console.warn('[ScreenCapture] Failed to finalize recording:', error);
        }
      }

      isRequestingCapture.current = false;
    })().finally(() => {
      finalizePromiseRef.current = null;
    });

    finalizePromiseRef.current = finalization;
    return finalization;
  }, [closeCaptureConnections, projectSessionId, projectId, userEmail]);

  const startCapture = useCallback(async () => {
    if (!enabled || !projectSessionId || !projectId || !userEmail) return false;
    if (streamRef.current) return true;
    if (isRequestingCapture.current) return false;

    isRequestingCapture.current = true;
    setIsCaptureRequestPending(true);
    partIndexRef.current = 0;
    uploadChainRef.current = Promise.resolve();
    hasUploadedSegmentRef.current = false;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: 15, 
          width: { ideal: 1280 }, 
          height: { ideal: 720 },
          displaySurface: 'monitor',
        } satisfies MediaTrackConstraints & { displaySurface: 'monitor' },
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
        setIsCaptureRequestPending(false);
        return false;
      }

    } catch (err) {
      isRequestingCapture.current = false;
      setIsCaptureRequestPending(false);
      console.warn('[ScreenCapture] User denied screen share or not supported:', err);
      setIsCapturing(false);
      return false;
    }

    setIsCapturing(true);
    isRequestingCapture.current = false;
    setIsCaptureRequestPending(false);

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
        queueSegmentUpload(e.data);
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



    // ── WebSocket signaling connection ────────────────────────────────────
    const token = useAuthStore.getState().token;
    const wsUrl = `${WS_BASE_URL}/ws/screen/${projectId}/${encodeURIComponent(userEmail)}?role=sender${
      token ? `&token=${encodeURIComponent(token)}` : ''
    }`;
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
    const connectSignaling = () => {
      if (
        streamRef.current !== stream
        || stream.getVideoTracks().every(track => track.readyState === 'ended')
      ) {
        return;
      }
      const existingSocket = wsRef.current;
      if (
        existingSocket
        && (existingSocket.readyState === WebSocket.OPEN
          || existingSocket.readyState === WebSocket.CONNECTING)
      ) {
        return;
      }

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = async () => {
        if (wsReconnectTimerRef.current !== null) {
          window.clearTimeout(wsReconnectTimerRef.current);
          wsReconnectTimerRef.current = null;
        }
        console.log('[ScreenCapture] Signaling WS connected as sender');
        try {
          const offer = await pc.createOffer({
            iceRestart: Boolean(pc.remoteDescription),
          });
          await pc.setLocalDescription(offer);
          ws.send(JSON.stringify({ type: 'offer', sdp: offer.sdp }));
        } catch (err) {
          console.error('[ScreenCapture] Failed to create offer:', err);
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          signalingChain = signalingChain.then(async () => {
            if (msg.type === 'answer') {
              await pc.setRemoteDescription(new RTCSessionDescription({
                type: 'answer',
                sdp: msg.sdp,
              }));
              await flushRemoteIceCandidates();
            } else if (msg.type === 'ice' && msg.candidate) {
              await addOrQueueRemoteIceCandidate(msg.candidate);
            } else if (msg.type === 'request_offer') {
              console.log('[ScreenCapture] Recruiter requested offer, performing ICE restart');
              const offer = await pc.createOffer({ iceRestart: true });
              await pc.setLocalDescription(offer);
              ws.send(JSON.stringify({ type: 'offer', sdp: offer.sdp }));
            } else if (msg.type === 'chat') {
              onChatMessageRef.current?.(msg.text);
            }
          }).catch(err => {
            console.warn('[ScreenCapture] Error processing signaling message:', err);
          });
        } catch (err) {
          console.warn('[ScreenCapture] Error processing signaling message:', err);
        }
      };

      ws.onerror = (err) => console.warn('[ScreenCapture] WS error:', err);
      ws.onclose = (event) => {
        console.log('[ScreenCapture] Signaling WS closed');
        if (wsRef.current === ws) {
          wsRef.current = null;
        }
        if (event.code === TENANT_INACTIVE_WS_CLOSE_CODE) {
          forceTenantLogout(event.reason);
          return;
        }
        if (event.code === 1008) {
          console.warn('[ScreenCapture] Signaling authorization was rejected');
          return;
        }
        if (
          streamRef.current === stream
          && stream.getVideoTracks().some(track => track.readyState === 'live')
          && wsReconnectTimerRef.current === null
        ) {
          wsReconnectTimerRef.current = window.setTimeout(() => {
            wsReconnectTimerRef.current = null;
            connectSignaling();
          }, 2_000);
        }
      };
    };

    connectSignaling();

    // Send ICE candidates to the receiver via WS
    pc.onicecandidate = (event) => {
      const currentSocket = wsRef.current;
      if (event.candidate && currentSocket?.readyState === WebSocket.OPEN) {
        currentSocket.send(JSON.stringify({ type: 'ice', candidate: event.candidate }));
      }
    };

    // Handle user stopping screen share via browser UI
    stream.getVideoTracks()[0].onended = () => {
      console.log('[ScreenCapture] User stopped screen share');
      void stopCapture();
    };
    return true;
  }, [
    enabled,
    projectSessionId,
    queueSegmentUpload,
    projectId,
    stopCapture,
    userEmail,
  ]);

  useEffect(() => {
    if (!enabled && (streamRef.current || recorderRef.current)) {
      void stopCapture();
    }
  }, [enabled, stopCapture]);

  const sendChatMessage = useCallback((text: string) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'chat', text }));
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      void stopCapture();
    };
  }, [stopCapture]);

  return {
    isCapturing,
    isCaptureRequestPending,
    startCapture,
    stopCapture,
    sendChatMessage,
  };
}
