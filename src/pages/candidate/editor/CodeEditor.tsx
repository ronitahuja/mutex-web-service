import React from 'react';
import Editor from '@monaco-editor/react';
import type { OnMount } from '@monaco-editor/react';
import { useEditorStore } from '../../../store/editorStore';
import { X } from 'lucide-react';

interface CodeEditorProps {
  projectId: string;
  onSave: (path: string, content: string) => void;
  readOnly?: boolean;
}

const FILE_ICON_COLORS: Record<string, string> = {
  js: '#f7df1e',
  jsx: '#61dafb',
  ts: '#3178c6',
  tsx: '#3178c6',
  py: '#3776ab',
  java: '#ed8b00',
  go: '#00add8',
  rs: '#ce412b',
  css: '#563d7c',
  html: '#e34c26',
  json: '#cbcb41',
  md: '#083fa1',
};

function getLanguage(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'ts': case 'tsx': return 'typescript';
    case 'js': case 'jsx': return 'javascript';
    case 'json': return 'json';
    case 'html': return 'html';
    case 'css': return 'css';
    case 'md': return 'markdown';
    case 'py': return 'python';
    case 'go': return 'go';
    case 'java': return 'java';
    case 'rs': return 'rust';
    case 'sh': return 'shell';
    default: return 'plaintext';
  }
}

function getFileColor(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  return FILE_ICON_COLORS[ext] || '#9ca3af';
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  onSave,
  readOnly = false,
}) => {
  const { currentFile, openFiles, updateFileContent, setCurrentFile, closeFile } = useEditorStore();

  const handleEditorChange = (value: string | undefined) => {
    if (!readOnly && value !== undefined && currentFile) {
      updateFileContent(currentFile.path, value);
    }
  };

  const handleEditorDidMount: OnMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      const state = useEditorStore.getState();
      if (!readOnly && state.currentFile) {
        onSave(state.currentFile.path, state.currentFile.content);
        state.setIsDirty(false);
      }
    });
  };

  if (!currentFile && openFiles.length === 0) {
    return (
      <div className="vscode-welcome">
        <div className="vscode-welcome-inner">
          <svg width="80" height="80" viewBox="0 0 100 100" fill="none" style={{ marginBottom: 16 }}>
            <rect width="100" height="100" rx="12" fill="#0078d4" opacity="0.1" />
            <path d="M25 30 L50 20 L75 30 L75 70 L50 80 L25 70 Z" stroke="#0078d4" strokeWidth="3" fill="none" />
            <path d="M50 20 L50 80" stroke="#0078d4" strokeWidth="2" />
            <path d="M25 30 L75 30" stroke="#0078d4" strokeWidth="2" />
          </svg>
          <p className="vscode-welcome-title">mutex</p>
          <p className="vscode-welcome-hint">Open a file from the Explorer to start editing</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', overflow: 'hidden', background: '#fff' }}>
      {/* VS Code file tabs */}
      <div className="vscode-tabs-bar">
        {openFiles.map((file) => {
          const isActive = currentFile?.path === file.path;
          const fileName = file.path.split('/').pop() || file.path;
          return (
            <div
              key={file.path}
              className={`vscode-tab${isActive ? ' vscode-tab--active' : ''}`}
              onClick={() => setCurrentFile(file)}
              title={file.path}
            >
              <span
                className="vscode-tab-dot"
                style={{ background: getFileColor(fileName) }}
              />
              <span className="vscode-tab-name">{fileName}</span>
              <button
                className="vscode-tab-close"
                onClick={(e) => {
                  e.stopPropagation();
                  closeFile(file.path);
                }}
                title="Close"
              >
                <X size={13} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Monaco Editor */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {currentFile && (
          <Editor
            height="100%"
            path={currentFile.path}
            language={getLanguage(currentFile.path)}
            value={currentFile.content}
            theme="vs"
            onChange={handleEditorChange}
            onMount={handleEditorDidMount}
            options={{
              minimap: { enabled: true, scale: 1 },
              fontSize: 13,
              lineHeight: 20,
              fontFamily: "'Cascadia Code', 'Consolas', 'Monaco', 'Courier New', monospace",
              fontLigatures: true,
              wordWrap: 'on',
              lineNumbersMinChars: 3,
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 2,
              cursorBlinking: 'blink',
              cursorStyle: 'line',
              renderLineHighlight: 'line',
              smoothScrolling: true,
              padding: { top: 8, bottom: 8 },
              readOnly,
              readOnlyMessage: {
                value: 'This assessment has been submitted. Code is available for review only.',
              },
            }}
          />
        )}
      </div>
    </div>
  );
};
