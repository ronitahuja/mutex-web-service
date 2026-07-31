import React, { useEffect, useRef } from 'react';
import { Terminal as XTerm } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { WebLinksAddon } from 'xterm-addon-web-links';
import 'xterm/css/xterm.css';
import {
  forceTenantLogout,
  TENANT_INACTIVE_WS_CLOSE_CODE,
} from '../../../utils/tenantAccess';
import { WS_BASE_URL } from '../../../services/apiConfig';
import { useAuthStore } from '../../../store/authStore';

interface TerminalProps {
  projectId: string;
  onReady?: () => void;
  onPreviewOpen?: (port: number) => void;
  onExpired?: () => void;
}

const TERMINAL_SESSION_EXPIRED = 4001;
const TERMINAL_SESSION_FORBIDDEN = 4003;
const TERMINAL_SESSION_NOT_FOUND = 4004;
const POLICY_VIOLATION = 1008;

export const Terminal: React.FC<TerminalProps> = ({
  projectId,
  onReady,
  onPreviewOpen,
  onExpired,
}) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const onReadyRef = useRef(onReady);
  const onPreviewOpenRef = useRef(onPreviewOpen);
  const onExpiredRef = useRef(onExpired);
  const candidateToken = useAuthStore(state =>
    state.user?.role === 'CANDIDATE' ? state.token : null,
  );

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    onPreviewOpenRef.current = onPreviewOpen;
  }, [onPreviewOpen]);

  useEffect(() => {
    onExpiredRef.current = onExpired;
  }, [onExpired]);

  useEffect(() => {
    if (!terminalRef.current) return;

    const term = new XTerm({
      cursorBlink: true,
      theme: {
        background: '#1e1e1e',
        foreground: '#cccccc',
        cursor: '#ffffff',
        selectionBackground: '#264f78',
        black: '#000000',
        red: '#cd3131',
        green: '#0dbc79',
        yellow: '#e5e510',
        blue: '#2472c8',
        magenta: '#bc3fbc',
        cyan: '#11a8cd',
        white: '#e5e5e5',
        brightBlack: '#666666',
        brightRed: '#f14c4c',
        brightGreen: '#23d18b',
        brightYellow: '#f5f543',
        brightBlue: '#3b8eea',
        brightMagenta: '#d670d6',
        brightCyan: '#29b8db',
        brightWhite: '#e5e5e5',
      },
      fontFamily: "'Cascadia Code', 'Consolas', 'Courier New', monospace",
      fontSize: 13,
      lineHeight: 1.4,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);

    // Default link handler for http/https URLs
    term.loadAddon(new WebLinksAddon((event, uri) => {
      // Intercept localhost/127.0.0.1
      const match = uri.match(/http:\/\/(localhost|127\.0\.0\.1):(\d+)/);
      if (match && onPreviewOpenRef.current) {
        event.preventDefault();
        onPreviewOpenRef.current(parseInt(match[2], 10));
      } else {
        window.open(uri, '_blank');
      }
    }));

    term.open(terminalRef.current);
    try {
      fitAddon.fit();
    } catch (e) {
      console.warn('fit failed on init', e);
    }

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    term.writeln('\x1b[90mPreparing your workspace...\x1b[0m');
    if (!candidateToken) {
      term.writeln(
        '\r\n\x1b[31mCandidate authentication is no longer available. '
          + 'Return to the invitation link and verify again.\x1b[0m',
      );
      return () => {
        xtermRef.current = null;
        fitAddonRef.current = null;
        term.dispose();
      };
    }

    const wsUrl = `${WS_BASE_URL}/ws/terminal/${projectId}`
      + `?token=${encodeURIComponent(candidateToken)}`;
    let active = true;
    let reconnectTimer: number | null = null;
    let ws: WebSocket | null = null;

    const connect = () => {
      if (!active || ws?.readyState === WebSocket.CONNECTING
        || ws?.readyState === WebSocket.OPEN) {
        return;
      }
      ws = new WebSocket(wsUrl);

      ws.onmessage = (event) => {
        const displayData = typeof event.data === 'string'
          ? event.data.replaceAll('Container ready', 'Workspace ready')
          : event.data;
        term.write(displayData);
        if (event.data.includes('Container ready')) {
          onReadyRef.current?.();
        }
      };

      ws.onerror = () => {
        // onclose owns the single reconnect path.
      };

      ws.onclose = (event) => {
        ws = null;
        if (!active) return;
        if (event.code === TENANT_INACTIVE_WS_CLOSE_CODE) {
          active = false;
          forceTenantLogout(event.reason);
          return;
        }
        if (event.code === TERMINAL_SESSION_EXPIRED) {
          active = false;
          term.writeln('\r\n\x1b[31mInterview time has ended.\x1b[0m');
          onExpiredRef.current?.();
          return;
        }
        if (
          event.code === POLICY_VIOLATION
          || event.code === TERMINAL_SESSION_FORBIDDEN
          || event.code === TERMINAL_SESSION_NOT_FOUND
        ) {
          active = false;
          term.writeln('\r\n\x1b[31mThis terminal session is no longer available.\x1b[0m');
          return;
        }
        term.writeln('\r\n\x1b[90mWorkspace connection lost. Retrying in 5 seconds...\x1b[0m');
        reconnectTimer = window.setTimeout(connect, 5000);
      };
    };

    connect();

    const dataSubscription = term.onData((data) => {
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(data);
      }
    });

    const handleResize = () => {
      try {
        fitAddon.fit();
      } catch {
        // The terminal can be temporarily hidden while its container resizes.
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      active = false;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      window.removeEventListener('resize', handleResize);
      dataSubscription.dispose();
      if (ws) {
        ws.onclose = null;
        ws.close();
        ws = null;
      }
      term.dispose();
    };
  }, [candidateToken, projectId]);

  return (
    <div
      ref={terminalRef}
      style={{
        width: '100%',
        height: '100%',
        background: '#1e1e1e',
        overflow: 'hidden',
      }}
    />
  );
};
