import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Code2, Files, Send, Bot, TerminalSquare, X } from 'lucide-react';
import { projectService } from '../../../services/projectService';
import { useEditorStore } from '../../../store/editorStore';
import { useTimerStore } from '../../../store/timerStore';
import { FileExplorer } from './FileExplorer';
import { CodeEditor } from './CodeEditor';
import { AiChat } from './AiChat';
import { Terminal } from './Terminal';
import { SubmitModal } from './SubmitModal';
import { Timer } from './Timer';
import { Button } from '../../../components/ui/Button';
import { Spinner } from '../../../components/ui/Spinner';
import toast from 'react-hot-toast';

// No mock projects. Fallback handled by UI state.

export const EditorPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { setCurrentFile, openFile } = useEditorStore();
  const { start, setElapsed, reset } = useTimerStore();

  const [bottomTab, setBottomTab] = useState<'terminal' | 'readme' | 'tests'>('terminal');
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  // Panel visibility toggles — exactly like VS Code
  const [showSidebar, setShowSidebar] = useState(true);
  const [showBottomPanel, setShowBottomPanel] = useState(true);
  const [showChatPanel, setShowChatPanel] = useState(true);

  const [isContainerReady, setIsContainerReady] = useState(false);
  const handleContainerReady = useCallback(() => setIsContainerReady(true), []);

  const { data: project, isLoading: projectLoading, error } = useQuery({
    queryKey: ['project', id],
    queryFn: () => {
      if (!id) throw new Error('No project id');
      return projectService.getProject(id);
    },
    enabled: !!id,
  });

  const { data: tree, isLoading: treeLoading } = useQuery({
    queryKey: ['projectTree', id],
    queryFn: () => projectService.getFileTree(id!),
    enabled: !!id && isContainerReady,
  });

  const saveMutation = useMutation({
    mutationFn: ({ path, content }: { path: string; content: string }) => {
      if (!id) return Promise.resolve();
      return projectService.saveFile(id, path, content).catch(() => {});
    },
  });

  const toastIdRef = React.useRef<string | null>(null);

  useEffect(() => {
    if (project) {
      setElapsed(project.elapsedSeconds || 0);
    }
    return () => { reset(); };
  }, [project]);

  useEffect(() => {
    if (isContainerReady) {
      start();
      if (toastIdRef.current) {
        toast.dismiss(toastIdRef.current);
        toastIdRef.current = null;
        toastIdRef.current = null;
      }
      toast.success('Connected to container!');
    } else {
      if (!toastIdRef.current) {
        toastIdRef.current = toast.loading('Connecting to container...', { duration: Infinity });
      }
    }
    return () => {
      if (toastIdRef.current) {
        toast.dismiss(toastIdRef.current);
        toastIdRef.current = null;
      }
    };
  }, [isContainerReady]);



  const handleFileClick = async (path: string) => {
    try {
      const content = await projectService.getFileContent(id!, path);
      const fileObj = { path, content, language: 'plaintext', isDirectory: false, sizeBytes: content.length };
      openFile(fileObj);
      setCurrentFile(fileObj);
    } catch (e) {
      console.error('Failed to load file content', e);
    }
  };

  // VS Code-style keyboard shortcuts for panel toggles
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && !e.shiftKey && e.key === 'b') {
        e.preventDefault();
        setShowSidebar(v => !v);
      }
      if (e.ctrlKey && e.key === '`') {
        e.preventDefault();
        setShowBottomPanel(v => !v);
      }
      if (e.ctrlKey && e.shiftKey && e.key === 'A') {
        e.preventDefault();
        setShowChatPanel(v => !v);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const [readmeContent, setReadmeContent] = useState('');

  useEffect(() => {
    if (tree) {
      useEditorStore.getState().setFileTree(tree);
      // Auto-open first file
      const firstFile = tree.find(f => !f.endsWith('/'));
      if (firstFile) {
        handleFileClick(firstFile);
      }
      
      // Fetch README if exists
      const readmePath = tree.find(f => f.toLowerCase() === 'readme.md');
      if (readmePath) {
        projectService.getFileContent(id!, readmePath).then(setReadmeContent).catch(() => {});
      }
    }
  }, [tree]);

  if (projectLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#f3f3f3', gap: 12 }}>
        <Spinner size="lg" />
        <p style={{ color: '#6f6f6f', fontSize: 14 }}>Loading project...</p>
      </div>
    );
  }

  if (error && !project) {
    const isTimeout = (error as any).response?.status === 403;
    const msg = (error as any).response?.data?.message || 'Failed to load project';

    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', gap: 16, backgroundColor: '#f9fafb' }}>
        {isTimeout ? (
          <>
            <div style={{ width: 64, height: 64, background: '#fee2e2', color: '#ef4444', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
              <X size={32} />
            </div>
            <h2 style={{ color: '#111827', fontSize: '24px', fontWeight: 600 }}>Time's Up!</h2>
            <p style={{ color: '#4b5563', fontSize: '15px' }}>{msg}</p>
          </>
        ) : (
          <>
            <h2 style={{ color: '#333' }}>Failed to load project</h2>
            <p style={{ color: '#666' }}>{msg}</p>
            <Button onClick={() => navigate('/practice')}>Back to Dashboard</Button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="vscode-layout">
      {/* ── Top Bar ─────────────────────────────────────────────── */}
      <div className="vscode-topbar">
        <div className="vscode-topbar-left">
          <button className="vscode-brand" onClick={() => navigate('/practice')} title="Back to dashboard">
            <Code2 size={16} />
            <span className="vscode-brand-text">mutex</span>
          </button>
          <span className="vscode-topbar-sep">/</span>
          <span className="vscode-project-crumb">{project?.name ?? '...'}</span>
        </div>
        <div className="vscode-topbar-center">
          <Timer />
        </div>
        <div className="vscode-topbar-right">
          {/* Submit is ALWAYS visible and prominent */}
          <button
            className="vscode-submit-btn"
            onClick={() => setShowSubmitModal(true)}
            id="editor-submit-button"
          >
            <Send size={13} style={{ marginRight: 5 }} />
            Submit
          </button>
        </div>
      </div>

      {/* ── Body ────────────────────────────────────────────────── */}
      <div className="vscode-body">

        {/* Activity Bar — click icons to toggle panels */}
        <div className="vscode-activity-bar">
          {/* Explorer toggle */}
          <button
            className={`vscode-activity-icon${showSidebar ? ' vscode-activity-icon--active' : ''}`}
            title={showSidebar ? 'Hide Explorer (Ctrl+B)' : 'Show Explorer (Ctrl+B)'}
            onClick={() => setShowSidebar(v => !v)}
          >
            <Files size={22} />
          </button>

          {/* Terminal toggle */}
          <button
            className={`vscode-activity-icon${showBottomPanel ? ' vscode-activity-icon--active' : ''}`}
            title={showBottomPanel ? 'Hide Terminal (Ctrl+`)' : 'Show Terminal (Ctrl+`)'}
            onClick={() => setShowBottomPanel(v => !v)}
          >
            <TerminalSquare size={22} />
          </button>

          {/* Chat toggle */}
          <button
            className={`vscode-activity-icon${showChatPanel ? ' vscode-activity-icon--active' : ''}`}
            title={showChatPanel ? 'Hide AI Chat (Ctrl+Shift+A)' : 'Show AI Chat (Ctrl+Shift+A)'}
            onClick={() => setShowChatPanel(v => !v)}
          >
            <Bot size={22} />
          </button>
        </div>

        {/* Sidebar / Explorer — conditionally rendered */}
        {showSidebar && (
          <div className="vscode-sidebar">
            <div className="vscode-sidebar-header">
              <span className="vscode-sidebar-title">EXPLORER</span>
              {/* Close button inside sidebar header, just like VS Code */}
              <button
                onClick={() => setShowSidebar(false)}
                style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: '#6f6f6f', display: 'flex', alignItems: 'center', padding: '2px 4px', borderRadius: 3 }}
                title="Close Explorer"
              >
                <X size={14} />
              </button>
            </div>
            <div className="vscode-sidebar-body">
              {treeLoading ? (
                <div style={{ padding: 20, textAlign: 'center', color: '#6f6f6f' }}>
                  <Spinner size="sm" />
                  <div style={{ marginTop: 10, fontSize: 12 }}>Loading files...</div>
                </div>
              ) : (
                <FileExplorer onFileClick={handleFileClick} />
              )}
            </div>
          </div>
        )}

        {/* Center Column: editor + bottom panel */}
        <div className="vscode-center">
          {/* Monaco editor area — always visible */}
          <div className="vscode-editor-area">
            <CodeEditor
              projectId={id || ''}
              onSave={(path, content) => saveMutation.mutate({ path, content })}
            />
          </div>

          {/* Bottom panel — conditionally rendered */}
          {showBottomPanel && (
            <div className="vscode-bottom-panel">
              {/* Panel tab bar */}
              <div className="vscode-panel-tabs">
                {(['terminal', 'readme', 'tests'] as const).map((tab) => (
                  <button
                    key={tab}
                    className={`vscode-panel-tab${bottomTab === tab ? ' vscode-panel-tab--active' : ''}`}
                    onClick={() => setBottomTab(tab)}
                  >
                    {tab === 'terminal' ? 'TERMINAL' : tab === 'readme' ? 'README' : 'TEST RESULTS'}
                  </button>
                ))}
                {/* Close panel button on right side of tab bar */}
                <button
                  onClick={() => setShowBottomPanel(false)}
                  style={{ marginLeft: 'auto', marginRight: 4, background: 'none', border: 'none', cursor: 'pointer', color: '#6f6f6f', display: 'flex', alignItems: 'center', padding: '0 6px', borderRadius: 3 }}
                  title="Close Panel"
                >
                  <X size={14} />
                </button>
              </div>

              {/* Panel content */}
              <div className="vscode-panel-content">
                {bottomTab === 'terminal' && <Terminal projectId={id || ''} onReady={handleContainerReady} />}
                {bottomTab === 'readme' && (
                  <div className="vscode-readme-content">
                    <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: 13, color: '#ccc', fontFamily: 'Consolas, monospace' }}>
                      {readmeContent}
                    </pre>
                  </div>
                )}
                {bottomTab === 'tests' && (
                  <div className="vscode-test-placeholder">
                    <p>Click <strong>Submit</strong> to run tests</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: AI Chat — conditionally rendered */}
        {showChatPanel && (
          <div className="vscode-right-panel">
            {/* Chat panel close button in header (handled inside AiChat) */}
            <AiChat projectId={id || ''} onClose={() => setShowChatPanel(false)} />
          </div>
        )}
      </div>

      <SubmitModal
        isOpen={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        projectId={id || ''}
      />
    </div>
  );
};
