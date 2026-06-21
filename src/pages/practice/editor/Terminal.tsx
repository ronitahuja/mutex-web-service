import React, { useEffect, useRef } from 'react';
import { Terminal as XTerm } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { WebLinksAddon } from 'xterm-addon-web-links';
import 'xterm/css/xterm.css';

interface TerminalProps {
  projectId: string;
  onReady?: () => void;
  onPreviewOpen?: (port: number) => void;
}

export const Terminal: React.FC<TerminalProps> = ({ projectId, onReady, onPreviewOpen }) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);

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
      if (match && onPreviewOpen) {
        event.preventDefault();
        onPreviewOpen(parseInt(match[2], 10));
      } else {
        window.open(uri, '_blank');
      }
    }));

    // Register a custom regex matcher just in case WebLinksAddon misses some weird formats
    term.registerLinkMatcher(/http:\/\/(localhost|127\.0\.0\.1):(\d+)/, (event, uri) => {
      const match = uri.match(/http:\/\/(localhost|127\.0\.0\.1):(\d+)/);
      if (match && onPreviewOpen) {
        event.preventDefault();
        onPreviewOpen(parseInt(match[2], 10));
      }
    });

    term.open(terminalRef.current);
    try {
      fitAddon.fit();
    } catch (e) {
      console.warn('fit failed on init', e);
    }

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    term.writeln('\x1b[90mConnecting to container...\x1b[0m');

    const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
    const wsBase = apiBase.replace(/^http/, 'ws');
    const wsUrl = `${wsBase}/ws/terminal/${projectId}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      // Backend sends the ready message, no need to mock it
    };

    ws.onmessage = (event) => {
      term.write(event.data);
      if (event.data.includes('Container ready') && onReady) {
        onReady();
      }
    };

    ws.onclose = () => {
      term.writeln('\r\n\x1b[90mDisconnected from container.\x1b[0m');
    };

    term.onData((data) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(data);
      }
    });

    const handleResize = () => {
      try {
        fitAddon.fit();
      } catch (e) {}
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      ws.close();
      term.dispose();
    };
  }, [projectId, onReady]);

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
