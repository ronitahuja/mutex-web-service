import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
} from '@tanstack/react-query';
import {
  AlertTriangle,
  Bot,
  Files,
  LogOut,
  MonitorPlay,
  Send,
  TerminalSquare,
  X,
} from 'lucide-react';
import { projectService } from '../../../services/projectService';
import { authService } from '../../../services/authService';
import { useEditorStore } from '../../../store/editorStore';
import { useTimerStore } from '../../../store/timerStore';
import { useAuthStore } from '../../../store/authStore';
import { useScreenCapture } from '../../../hooks/useScreenCapture';
import { FileExplorer } from './FileExplorer';
import { CodeEditor } from './CodeEditor';
import { AiChat } from './AiChat';
import { Terminal } from './Terminal';
import { SubmitModal } from './SubmitModal';
import { FinishTestModal } from './FinishTestModal';
import { Timer } from './Timer';
import { Button } from '../../../components/ui/Button';
import { Spinner } from '../../../components/ui/Spinner';
import toast from 'react-hot-toast';
import axios from 'axios';
import CandidateChat from '../../../components/chat/CandidateChat';
import type { CandidateChatHandle } from '../../../components/chat/CandidateChat';
import { BrandLogo } from '../../../components/BrandLogo';
import { getTenantLogoUrl } from '../../../services/recruiterBrandingService';
import {
  getTenantThemeStyle,
  normalizeTenantThemeColor,
} from '../../../utils/tenantTheme';
import { API_BASE_URL } from '../../../services/apiConfig';
import { saveCandidateCompletionBranding } from '../../../utils/candidateCompletion';

// No mock projects. Fallback handled by UI state.

interface EditorPageProps {
  sessionId?: string;
}

export const EditorPage: React.FC<EditorPageProps> = ({ sessionId }) => {
  const { id: routeSessionId } = useParams<{ id: string }>();
  const id = sessionId || routeSessionId;
  const navigate = useNavigate();
  const { setCurrentFile, openFile } = useEditorStore();
  const { start, pause, setElapsed, reset } = useTimerStore();
  const user = useAuthStore(state => state.user);
  const updateUser = useAuthStore(state => state.updateUser);
  const logout = useAuthStore(state => state.logout);
  const candidate = user?.role === 'CANDIDATE' ? user : null;
  const { data: currentCandidateProfile } = useQuery({
    queryKey: ['auth', 'candidate-profile', candidate?.id],
    queryFn: authService.getProfile,
    enabled: Boolean(candidate),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });
  const brandedCandidate =
    currentCandidateProfile?.role === 'CANDIDATE'
      ? currentCandidateProfile
      : candidate;
  const candidateCompanyName =
    brandedCandidate?.companyName?.trim() || 'Organization';
  const candidateThemeColor = normalizeTenantThemeColor(
    brandedCandidate?.themeColor,
  );
  const candidateCompanyLogoKey = brandedCandidate?.companyLogoKey;
  const candidateLogoUrl = getTenantLogoUrl(
    candidateCompanyLogoKey,
  );
  const [failedCandidateLogoUrl, setFailedCandidateLogoUrl] =
    useState<string | null>(null);
  const visibleCandidateLogoUrl =
    candidateLogoUrl !== failedCandidateLogoUrl
      ? candidateLogoUrl
      : undefined;
  const candidateThemeStyle = getTenantThemeStyle(candidateThemeColor);

  useEffect(() => {
    if (currentCandidateProfile?.role !== 'CANDIDATE') return;
    updateUser({
      tenantId: currentCandidateProfile.tenantId,
      companyName: currentCandidateProfile.companyName,
      companyLogoKey: currentCandidateProfile.companyLogoKey,
      themeColor: normalizeTenantThemeColor(
        currentCandidateProfile.themeColor,
      ),
    });
  }, [
    currentCandidateProfile,
    updateUser,
  ]);

  const [bottomTab, setBottomTab] = useState<'terminal' | 'readme' | 'tests' | 'preview'>('terminal');
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const handleCloseSubmit = useCallback(() => setShowSubmitModal(false), []);
  const [previewPort, setPreviewPort] = useState<number | null>(null);
  const handlePreviewOpen = useCallback((port: number) => {
    setPreviewPort(port);
    setBottomTab('preview');
  }, []);

  // Panel visibility toggles — exactly like VS Code
  const [showSidebar, setShowSidebar] = useState(true);
  const [showBottomPanel, setShowBottomPanel] = useState(true);
  const [showChatPanel, setShowChatPanel] = useState(true);

  const [isContainerReady, setIsContainerReady] = useState(false);
  const [deadlineExpired, setDeadlineExpired] = useState(false);
  const [timeoutFinalization, setTimeoutFinalization] = useState<
    'idle' | 'finalizing' | 'completed' | 'failed'
  >('idle');
  const handleContainerReady = useCallback(() => setIsContainerReady(true), []);

  const { data: project, isLoading: projectLoading, error } = useQuery({
    queryKey: ['project', id],
    queryFn: () => {
      if (!id) throw new Error('No project id');
      return projectService.getProject(id);
    },
    enabled: !!id,
    refetchInterval: query =>
      showSubmitModal
        || isTerminalProjectRequestError(query.state.error)
        ? false
        : 30_000,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: query =>
      !showSubmitModal
        && !isTerminalProjectRequestError(query.state.error),
    retry: (failureCount, queryError) => {
      if (isTerminalProjectRequestError(queryError)) {
        return false;
      }
      return failureCount < 1;
    },
  });
  const projectCompleted = project?.status === 'COMPLETED';

  const {
    data: treePages,
    fetchNextPage: fetchNextTreePage,
    hasNextPage: hasNextTreePage,
    isFetchingNextPage: treeNextPageLoading,
    isLoading: treeLoading,
  } = useInfiniteQuery({
    queryKey: ['projectTree', id],
    queryFn: ({ pageParam }) => projectService.getFileTree(id!, {
      page: pageParam,
      size: 100,
    }),
    initialPageParam: 0,
    getNextPageParam: lastPage => (
      lastPage.last ? undefined : lastPage.page + 1
    ),
    enabled: !!id && isContainerReady,
  });
  const tree = useMemo(
    () => [...new Set(
      treePages?.pages.flatMap(page => page.items) ?? [],
    )],
    [treePages],
  );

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
  }, [project, reset, setElapsed]);

  useEffect(() => {
    if (isContainerReady) {
      start();
      if (toastIdRef.current) {
        toast.dismiss(toastIdRef.current);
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
  }, [isContainerReady, start]);

  // ── Screen Capture (for interview/recruiter sessions) ─────────────────────
  const userEmail = user?.role === 'CANDIDATE' ? user.email : null;
  // project.projectId is the recruiter's project ID — the channel we stream to
  const projectId = project?.projectId || null;

  const candidateChatRef = React.useRef<CandidateChatHandle>(null);
  const handleIncomingChatMessage = useCallback((text: string) => {
    candidateChatRef.current?.receiveMessage(text);
  }, []);

  const {
    isCapturing,
    isCaptureRequestPending,
    startCapture,
    stopCapture,
    sendChatMessage,
  } = useScreenCapture({
    projectSessionId: id ?? null,
    projectId,
    userEmail,
    enabled: !deadlineExpired
      && isContainerReady
      && !!projectId,
    onChatMessage: handleIncomingChatMessage,
  });
  const screenShareStartedKey = id ? `mutex:screen-share-started:${id}` : null;
  const hasSharedScreenBefore = Boolean(
    screenShareStartedKey
      && (localStorage.getItem(screenShareStartedKey) === 'true'
        || sessionStorage.getItem(screenShareStartedKey) === 'true'),
  );

  const handleStartScreenShare = useCallback(async () => {
    const started = await startCapture();
    if (!started) return;

    if (screenShareStartedKey) {
      localStorage.setItem(screenShareStartedKey, 'true');
    }
  }, [screenShareStartedKey, startCapture]);

  const handleFinishTest = useCallback(async () => {
    try {
      await stopCapture();
      if (id) {
        await projectService.finishProject(id);
      }
      const completionBranding = {
        companyName: candidateCompanyName,
        companyLogoKey: candidateCompanyLogoKey,
        themeColor: candidateThemeColor,
      };
      saveCandidateCompletionBranding(completionBranding);
      logout();
      navigate('/interview/completed', {
        replace: true,
        state: completionBranding,
      });
    } catch (finishError) {
      toast.error('The test could not be finished. Please retry.');
      throw finishError;
    }
  }, [
    candidateCompanyLogoKey,
    candidateCompanyName,
    candidateThemeColor,
    id,
    logout,
    navigate,
    stopCapture,
  ]);

  const timeoutFinalizationRef = React.useRef<Promise<void> | null>(null);
  const handleDeadlineExpired = useCallback(() => {
    setIsContainerReady(false);
    setDeadlineExpired(true);
    setTimeoutFinalization('finalizing');
    pause();

    if (!id || timeoutFinalizationRef.current) return;
    timeoutFinalizationRef.current = (async () => {
      try {
        await stopCapture();
        await projectService.completeTimedOutProject(id);
        setTimeoutFinalization('completed');
      } catch (timeoutError) {
        console.error('Failed to finalize timed-out interview', timeoutError);
        setTimeoutFinalization('failed');
      }
    })();
  }, [id, pause, stopCapture]);

  const handleFileClick = useCallback(async (path: string) => {
    try {
      const content = await projectService.getFileContent(id!, path);
      const fileObj = { path, content, language: 'plaintext', isDirectory: false, sizeBytes: content.length };
      openFile(fileObj);
      setCurrentFile(fileObj);
    } catch (e) {
      console.error('Failed to load file content', e);
    }
  }, [id, openFile, setCurrentFile]);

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
  const initializedTreeSessionRef = React.useRef<string | null>(null);
  const loadedReadmeRef = React.useRef<string | null>(null);

  useEffect(() => {
    useEditorStore.getState().setFileTree(tree);

    if (tree.length > 0 && initializedTreeSessionRef.current !== id) {
      initializedTreeSessionRef.current = id ?? null;
      const firstFile = tree.find(f => !f.endsWith('/'));
      if (firstFile) {
        handleFileClick(firstFile);
      }
    }

    const readmePath = tree.find(f => f.toLowerCase() === 'readme.md');
    const readmeKey = id && readmePath ? `${id}:${readmePath}` : null;
    if (readmePath && readmeKey && loadedReadmeRef.current !== readmeKey) {
      loadedReadmeRef.current = readmeKey;
      projectService.getFileContent(id!, readmePath)
        .then(setReadmeContent)
        .catch(() => {});
    }
  }, [handleFileClick, id, tree]);

  if (projectLoading) {
    return (
      <div
        className="candidate-project-state candidate-project-state--loading"
        style={candidateThemeStyle}
      >
        <Spinner size="lg" />
        <p style={{ color: '#6f6f6f', fontSize: 14 }}>Loading project...</p>
      </div>
    );
  }

  const projectErrorStatus = axios.isAxiosError(error)
    ? error.response?.status
    : undefined;
  const projectErrorCode = axios.isAxiosError<{ code?: string }>(error)
    ? error.response?.data?.code
    : undefined;
  const projectSetupUnavailable =
    projectErrorCode === 'CANDIDATE_PROJECT_NOT_READY';
  const serverExpired =
    projectErrorCode === 'CANDIDATE_SESSION_EXPIRED';
  const serverSubmitted =
    projectErrorCode === 'CANDIDATE_SESSION_SUBMITTED';
  const serverCompleted =
    projectErrorCode === 'CANDIDATE_SESSION_COMPLETED';
  const projectExpired = project?.status === 'EXPIRED';
  const projectSubmitted = project?.status === 'SUBMITTED'
    || projectCompleted;
  const projectHasEnded = projectExpired || projectCompleted;
  const projectAccessDenied = projectErrorStatus === 403;
  const projectUnavailable = projectErrorStatus === 404;

  if (
    !showSubmitModal
    && (
      deadlineExpired
      || serverExpired
      || serverSubmitted
      || serverCompleted
      || projectHasEnded
      || projectAccessDenied
      || projectUnavailable
      || projectSetupUnavailable
      || (error && !project)
    )
  ) {
    const isTimeout = deadlineExpired || serverExpired || projectExpired;
    const msg = deadlineExpired
      ? timeoutFinalization === 'finalizing'
        ? 'Saving your final recording and ending the interview...'
        : timeoutFinalization === 'completed'
          ? 'Your interview was ended and submitted automatically.'
          : timeoutFinalization === 'failed'
            ? 'The interview ended, but automatic submission could not be confirmed.'
            : 'The allotted interview time has ended.'
      : axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message || 'Failed to load project'
        : projectHasEnded
          ? projectSubmitted
            ? 'This interview has already been submitted.'
            : 'This interview session is no longer active.'
          : 'Failed to load project';

    return (
      <div
        className="candidate-project-state candidate-project-state--error"
        style={candidateThemeStyle}
      >
        {isTimeout ? (
          <>
            <div style={{ width: 64, height: 64, background: '#fee2e2', color: '#ef4444', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
              <X size={32} />
            </div>
            <h2 style={{ color: '#111827', fontSize: '24px', fontWeight: 600 }}>Time's Up!</h2>
            <p style={{ color: '#4b5563', fontSize: '15px' }}>{msg}</p>
          </>
        ) : projectSubmitted || serverSubmitted || serverCompleted ? (
          <>
            <div style={{ width: 64, height: 64, background: '#dcfce7', color: '#16a34a', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
              <Send size={30} />
            </div>
            <h2 style={{ color: '#111827', fontSize: '24px', fontWeight: 600 }}>
              Interview submitted
            </h2>
            <p style={{ color: '#4b5563', fontSize: '15px' }}>{msg}</p>
          </>
        ) : projectSetupUnavailable ? (
          <div
            role="alert"
            style={{
              width: 'min(440px, calc(100vw - 32px))',
              border: '1px solid var(--workspace-primary-outline)',
              borderRadius: 12,
              background: 'var(--workspace-primary-container)',
              padding: 24,
              textAlign: 'center',
            }}
          >
            <AlertTriangle
              size={34}
              style={{ color: 'var(--workspace-primary)', margin: '0 auto 12px' }}
            />
            <h2 style={{ color: 'var(--workspace-primary-hover)', fontSize: 22, fontWeight: 600, marginBottom: 8 }}>
              Interview setup unavailable
            </h2>
            <p style={{ color: 'var(--workspace-primary-hover)', fontSize: 15, lineHeight: 1.5 }}>
              {msg}
            </p>
          </div>
        ) : (
          <>
            <h2 style={{ color: '#333' }}>
              {projectAccessDenied ? 'Candidate access unavailable' : 'Failed to load project'}
            </h2>
            <p style={{ color: '#666' }}>{msg}</p>
            <Button onClick={() => navigate('/')}>Return Home</Button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="vscode-layout" style={candidateThemeStyle}>
      {/* ── Top Bar ─────────────────────────────────────────────── */}
      <div className="vscode-topbar">
        <div className="vscode-topbar-left">
          <button
            className="vscode-brand"
            onClick={() => navigate('/')}
            title={`Return to ${candidateCompanyName}`}
          >
            {visibleCandidateLogoUrl ? (
              <img
                src={visibleCandidateLogoUrl}
                alt=""
                aria-hidden="true"
                className="vscode-brand-logo"
                onError={() => setFailedCandidateLogoUrl(
                  candidateLogoUrl || null,
                )}
              />
            ) : (
              <BrandLogo className="vscode-brand-logo" />
            )}
            <span className="vscode-brand-text">
              {candidateCompanyName}
            </span>
          </button>
          <span className="vscode-topbar-sep">/</span>
          <span className="vscode-project-crumb">{project?.name ?? '...'}</span>
        </div>
        <div className="vscode-topbar-center">
          <Timer
            key={project?.expiresAt}
            initialRemainingSeconds={project?.remainingSeconds}
            onExpire={handleDeadlineExpired}
            onRemainingChange={setRemainingSeconds}
          />
        </div>
        <div className="vscode-topbar-right">
          <button
            className="vscode-submit-btn"
            onClick={() => setShowSubmitModal(true)}
            id="editor-submit-button"
          >
            <Send size={13} style={{ marginRight: 5 }} />
            Submit
          </button>
          <button
            className="vscode-finish-btn"
            onClick={() => setShowFinishModal(true)}
            id="editor-finish-button"
          >
            <LogOut size={13} style={{ marginRight: 5 }} />
            Finish Test
          </button>
        </div>
      </div>

      {/* ── Body ────────────────────────────────────────────────── */}
      <div className="vscode-body">

        {/* Activity Bar — click icons to toggle panels */}
        <div className="vscode-activity-bar">
          {/* Explorer toggle */}
          <button
            type="button"
            className={`vscode-activity-icon${showSidebar ? ' vscode-activity-icon--active' : ''}`}
            title={showSidebar ? 'Hide Explorer (Ctrl+B)' : 'Show Explorer (Ctrl+B)'}
            aria-label={showSidebar ? 'Hide file explorer' : 'Show file explorer'}
            onClick={() => setShowSidebar(v => !v)}
          >
            <Files size={22} />
          </button>

          {/* Terminal toggle */}
          <button
            type="button"
            className={`vscode-activity-icon${showBottomPanel ? ' vscode-activity-icon--active' : ''}`}
            title={showBottomPanel ? 'Hide Terminal (Ctrl+`)' : 'Show Terminal (Ctrl+`)'}
            aria-label={showBottomPanel ? 'Hide terminal panel' : 'Show terminal panel'}
            onClick={() => setShowBottomPanel(v => !v)}
          >
            <TerminalSquare size={22} />
          </button>

          {/* Chat toggle */}
          {project?.llmOptions && project.llmOptions.length > 0 && (
            <button
              type="button"
              className={`vscode-activity-icon${showChatPanel ? ' vscode-activity-icon--active' : ''}`}
              title={showChatPanel ? 'Hide AI Chat (Ctrl+Shift+A)' : 'Show AI Chat (Ctrl+Shift+A)'}
              aria-label={showChatPanel ? 'Hide AI assistant' : 'Show AI assistant'}
              onClick={() => setShowChatPanel(v => !v)}
            >
              <Bot size={22} />
            </button>
          )}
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
                <FileExplorer
                  onFileClick={handleFileClick}
                  hasMore={Boolean(hasNextTreePage)}
                  loadingMore={treeNextPageLoading}
                  onLoadMore={() => {
                    void fetchNextTreePage();
                  }}
                />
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
                {(['terminal', 'preview', 'readme', 'tests'] as const).map((tab) => (
                  <button
                    key={tab}
                    className={`vscode-panel-tab${bottomTab === tab ? ' vscode-panel-tab--active' : ''}`}
                    onClick={() => setBottomTab(tab)}
                  >
                    {tab === 'terminal' ? 'TERMINAL' : tab === 'preview' ? 'WEB PREVIEW' : tab === 'readme' ? 'README' : 'TEST RESULTS'}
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
                {bottomTab === 'terminal' && (
                  <Terminal
                    projectId={id || ''}
                    onReady={handleContainerReady}
                    onPreviewOpen={handlePreviewOpen}
                    onExpired={handleDeadlineExpired}
                  />
                )}
                {bottomTab === 'preview' && (
                  <div style={{ width: '100%', height: '100%', background: '#fff' }}>
                    {previewPort ? (
                      <iframe
                        src={`${API_BASE_URL}/api/preview/${id}/${previewPort}/`}
                        style={{ width: '100%', height: '100%', border: 'none' }}
                        title="Web Preview"
                      />
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#666' }}>
                        No preview port selected. Click a localhost URL in the terminal.
                      </div>
                    )}
                  </div>
                )}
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
        {project?.llmOptions
          && project.llmOptions.length > 0 && (
          <div className="vscode-right-panel" hidden={!showChatPanel}>
            <AiChat projectId={id || ''} llmOptions={project.llmOptions} onClose={() => setShowChatPanel(false)} />
          </div>
        )}
      </div>

      {showSubmitModal && (
        <SubmitModal
          onClose={handleCloseSubmit}
          projectId={id || ''}
        />
      )}

      {showFinishModal && (
        <FinishTestModal
          remainingSeconds={remainingSeconds}
          onClose={() => setShowFinishModal(false)}
          onConfirm={handleFinishTest}
        />
      )}

      {isContainerReady
        && projectId
        && !showSubmitModal
        && !showFinishModal
        && !isCapturing && (
        <div
          className="screen-share-gate"
          role="dialog"
          aria-modal="true"
          aria-labelledby="screen-share-gate-title"
          aria-describedby="screen-share-gate-description"
        >
          <div className="screen-share-gate__card">
            <MonitorPlay className="screen-share-gate__icon" size={52} aria-hidden="true" />
            <h2 id="screen-share-gate-title">
              {hasSharedScreenBefore
                ? 'Resume screen sharing'
                : 'Share your screen to start'}
            </h2>
            <p id="screen-share-gate-description">
              {hasSharedScreenBefore
                ? 'The browser ended screen capture after a refresh or stopped share. Share your entire screen again to reconnect the live monitor and continue.'
                : 'This is a proctored assessment. Share your entire screen to open the workspace; tabs and individual windows are not allowed.'}
            </p>
            <Button
              onClick={() => void handleStartScreenShare()}
              disabled={isCaptureRequestPending}
              size="lg"
              className="screen-share-gate__button"
            >
              {isCaptureRequestPending
                ? 'Waiting for screen selection…'
                : hasSharedScreenBefore
                  ? 'Resume entire screen'
                  : 'Share entire screen'}
            </Button>
          </div>
        </div>
      )}
      {isContainerReady
        && projectId
        && userEmail
        && (
        <CandidateChat
          ref={candidateChatRef}
          projectId={projectId}
          candidateEmail={userEmail}
          onSendMessage={sendChatMessage}
        />
      )}
    </div>
  );
};

function isTerminalProjectRequestError(error: unknown) {
  if (!axios.isAxiosError<{ code?: string }>(error)) return false;
  return error.response?.data?.code === 'CANDIDATE_PROJECT_NOT_READY'
    || Boolean(
      error.response?.status
      && [403, 404, 409, 410].includes(error.response.status),
    );
}
