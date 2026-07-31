import React, {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import axios from 'axios';
import JSZip from 'jszip';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { recruiterService } from '../../services/recruiterService';
import { ScreenRecordingModal } from '../../components/ScreenRecordingModal';
import { ProjectIndexingBlocker } from '../../components/ProjectIndexingBlocker';
import {
  DataTable,
  type DataTableColumn,
} from '../../components/ui/DataTable';
import type {
  PageResponse,
  Project,
  ProjectAccess,
  ProjectSavePayload,
} from '../../types';
import {
  LlmConfigModal,
  type LLMConfig,
} from '../../components/LlmConfigModal';

import {
  ArrowLeft, Plus, Trash2, Edit2, X,
  CheckCircle, Globe, Terminal, FileSearch, ChevronDown, Code2, FlaskConical,
  File, Folder, FolderOpen, ChevronRight, Download, UserPlus, Eye, Bot, MessageCircle,
  Wrench, LoaderCircle, RefreshCw, EyeOff, ShieldCheck,
  AlertTriangle
} from 'lucide-react';
import toast from 'react-hot-toast';
import RecruiterChatPanel from './RecruiterChatPanel';
import { useAuthStore } from '../../store/authStore';
import {
  capabilityLabel,
  normalizeLlmCapabilities,
} from '../../utils/llmCapabilities';
import { getApiErrorMessage } from '../../utils/apiError';
import {
  terminalApprovalService,
  type CommandApprovalRequest,
} from '../../services/terminalApprovalService';
import { RecruiterNotificationBell } from '../../components/RecruiterNotificationBell';
import { useRecruiterBranding } from '../../hooks/useRecruiterBranding';
import { getTenantThemeStyle } from '../../utils/tenantTheme';
import { BrandLogo } from '../../components/BrandLogo';
import { useServerTable } from '../../hooks/useServerTable';
import { emptyPage } from '../../utils/pagination';
import {
  readReloadDraft,
  useReloadDraft,
} from '../../hooks/useReloadDraft';


/* ── File Explorer ── */
interface FileTreeNode {
  name: string; path: string; isDirectory: boolean; children: FileTreeNode[];
}

const MAX_PROJECT_ARCHIVE_BYTES = 100 * 1024 * 1024;
const IGNORED_PROJECT_UPLOAD_DIRECTORIES = new Set([
  '.git',
  '.idea',
  '.next',
  '.nuxt',
  '.pytest_cache',
  '.mypy_cache',
  '.ruff_cache',
  '.venv',
  '.vscode',
  '__macosx',
  '__pycache__',
  'build',
  'coverage',
  'dist',
  'env',
  'node_modules',
  'target',
  'venv',
]);

function isUploadableProjectFile(relativePath: string) {
  const normalized = relativePath.replaceAll('\\', '/').toLocaleLowerCase();
  const segments = normalized.split('/').filter(Boolean);
  const filename = segments.at(-1) || '';
  const containsIgnoredDirectory = segments
    .slice(0, -1)
    .some(segment => IGNORED_PROJECT_UPLOAD_DIRECTORIES.has(segment));
  const forbiddenSecret = filename === '.env'
    || (filename.startsWith('.env.') && filename !== '.env.example')
    || filename.endsWith('.env')
    || filename.endsWith('.pem')
    || filename.endsWith('.key')
    || filename === 'id_rsa'
    || filename === 'id_ed25519';
  const generatedFile = filename === '.ds_store'
    || filename.endsWith('.pyc')
    || filename.endsWith('.pyo');
  return !containsIgnoredDirectory && !forbiddenSecret && !generatedFile;
}

const CANDIDATE_STATUS_LABELS: Record<ProjectAccess['status'], string> = {
  SENDING: 'Sending',
  INVITED: 'Invited',
  JOINED: 'Joined',
  COMPLETED: 'Completed',
  EXPIRED: 'Expired',
  DELIVERY_FAILED: 'Delivery failed',
  LINK_UPDATE_REQUIRED: 'Link update required',
  REVOKED: 'Revoked',
};

function formatCandidateDate(value?: string) {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '—' : parsed.toLocaleString();
}

function formatSubmissionElapsed(value?: number) {
  if (value === undefined) return '—';
  const safeSeconds = Math.max(0, value);
  const days = Math.floor(safeSeconds / 86_400);
  const hours = Math.floor((safeSeconds % 86_400) / 3_600);
  const minutes = Math.floor((safeSeconds % 3_600) / 60);
  const seconds = safeSeconds % 60;
  const clock = [hours, minutes, seconds]
    .map(part => part.toString().padStart(2, '0'))
    .join(':');
  return days > 0 ? `${days}d ${clock}` : clock;
}

function isCandidateSessionLive(candidate: ProjectAccess) {
  return candidate.screenLive || candidate.sessionStatus === 'ACTIVE';
}

function canViewCandidateSession(candidate: ProjectAccess) {
  return candidate.status === 'JOINED'
    || candidate.status === 'COMPLETED'
    || candidate.status === 'EXPIRED';
}

function normalizeChallengeTags(values: string[]) {
  const seen = new Set<string>();
  return values
    .map(value => value.trim())
    .filter(Boolean)
    .filter(value => {
      const normalized = value.toLocaleLowerCase();
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    });
}

function normalizeLlmProviderForModal(provider: string) {
  const normalized = provider.trim().toLowerCase();
  if (normalized === 'gemini') return 'google';
  if (normalized === 'claude') return 'anthropic';
  if (
    normalized === 'openai'
    || normalized === 'openrouter'
    || normalized === 'anthropic'
    || normalized === 'google'
    || normalized === 'custom'
  ) {
    return normalized;
  }
  return 'custom';
}

function buildTree(paths: string[]): FileTreeNode {
  const root: FileTreeNode = { name: 'root', path: '', isDirectory: true, children: [] };
  paths.forEach((filePath) => {
    const parts = filePath.split('/').filter(Boolean);
    let current = root;
    parts.forEach((part, index) => {
      const isLast = index === parts.length - 1;
      let child = current.children.find((c) => c.name === part);
      if (!child) {
        child = { name: part, path: parts.slice(0, index + 1).join('/'), isDirectory: !isLast, children: [] };
        current.children.push(child);
      }
      current = child as FileTreeNode;
    });
  });
  const sort = (node: FileTreeNode) => {
    node.children.sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    node.children.forEach(sort);
  };
  sort(root);
  return root;
}

// Collect all file paths that start with a given folder prefix
function collectPaths(node: FileTreeNode): string[] {
  if (!node.isDirectory) return [node.path];
  return node.children.flatMap(collectPaths);
}

const TreeNode: React.FC<{
  node: FileTreeNode;
  depth: number;
  allPaths: string[];
  onDelete: (paths: string[]) => void;
  onOpen: (path: string, name: string) => void;
}> = ({ node, depth, allPaths, onDelete, onOpen }) => {
  const [expanded, setExpanded] = useState(true);
  const indent = 8 + depth * 16;

  if (node.isDirectory) {
    return (
      <div>
        <div className="admin-vsc-row" style={{ paddingLeft: indent }}>
          <button className="admin-vsc-tree-toggle" onClick={() => setExpanded(!expanded)} style={{ textAlign: 'left' }}>
            <span style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
              {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            </span>
            <span style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
              {expanded
                ? <FolderOpen size={14} style={{ color: '#dcb67a' }} />
                : <Folder size={14} style={{ color: '#dcb67a' }} />}
            </span>
            <span className="admin-vsc-name admin-vsc-name--dir">{node.name}</span>
          </button>
          <button
            className="admin-vsc-del"
            title={`Delete folder ${node.name}`}
            onClick={() => {
              if (confirm(`Delete folder "${node.name}" and all its contents?`)) {
                onDelete(collectPaths(node));
              }
            }}
          ><Trash2 size={12} /></button>
        </div>
        {expanded && <div>{node.children.map((child) =>
          <TreeNode key={child.path} node={child} depth={depth + 1} allPaths={allPaths} onDelete={onDelete} onOpen={onOpen} />
        )}</div>}
      </div>
    );
  }
  return (
    <div className="admin-vsc-row" style={{ paddingLeft: indent + 16 }}>
      <button className="admin-vsc-tree-toggle admin-vsc-tree-toggle--file" onClick={() => onOpen(node.path, node.name)}>
        <span style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
          <File size={13} style={{ color: '#7ec8e3' }} />
        </span>
        <span className="admin-vsc-name admin-vsc-name--file">{node.name}</span>
      </button>
      <button
        className="admin-vsc-del"
        title={`Delete file ${node.name}`}
        onClick={() => {
          if (confirm(`Delete file "${node.name}"?`)) {
            onDelete([node.path]);
          }
        }}
      ><Trash2 size={12} /></button>
    </div>
  );
};

type ProjectFileEditorDraft = {
  path: string;
  name: string;
  content: string;
};

function canPersistProjectFileDraft(path: string) {
  return !/(^|\/)\.env(?:\.|$)|credential|credentials|secret|secrets/i.test(
    path,
  );
}

const SimpleFileExplorer: React.FC<{
  paths: string[];
  projectId: string;
  onDelete: (deletedPaths: string[]) => void;
  onChanged: () => void;
  totalFiles?: number;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}> = ({
  paths,
  projectId,
  onDelete,
  onChanged,
  totalFiles = paths.length,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
}) => {
  const tree = React.useMemo(() => buildTree(paths), [paths]);
  const [rootExpanded, setRootExpanded] = useState(true);
  const fileEditorDraftKey = `mutex:recruiter-file-editor:${projectId}`;
  const [initialFileEditorDraft] = useState(
    () => readReloadDraft<ProjectFileEditorDraft | null>(
      fileEditorDraftKey,
      null,
    ),
  );

  // File viewer state
  const [openFile, setOpenFile] = useState<{
    path: string;
    name: string;
    content: string;
    loading: boolean;
  } | null>(() => initialFileEditorDraft
    ? { ...initialFileEditorDraft, loading: false }
    : null);
  const [editedContent, setEditedContent] = useState(
    initialFileEditorDraft?.content || '',
  );
  const [editedFiles, setEditedFiles] = useState<Record<string, string>>(
    () => initialFileEditorDraft
      ? { [initialFileEditorDraft.path]: initialFileEditorDraft.content }
      : {},
  );
  useReloadDraft<ProjectFileEditorDraft | null>(
    fileEditorDraftKey,
    openFile
      && !openFile.loading
      && canPersistProjectFileDraft(openFile.path)
      ? {
        path: openFile.path,
        name: openFile.name,
        content: editedContent,
      }
      : null,
  );

  const handleOpen = useCallback(async (path: string, name: string) => {
    setOpenFile({ path, name, content: '', loading: true });
    try {
      const content = await recruiterService.getProjectFileContent(projectId, path);
      const resolved = editedFiles[path] ?? content;
      setOpenFile({ path, name, content: resolved, loading: false });
      setEditedContent(resolved);
    } catch {
      setOpenFile({ path, name, content: '(failed to load)', loading: false });
      setEditedContent('(failed to load)');
    }
  }, [projectId, editedFiles]);

  const handleSaveEdit = async () => {
    if (!openFile) return;
    try {
      await recruiterService.updateProjectFile(projectId, openFile.path, editedContent);
      setEditedFiles(prev => ({ ...prev, [openFile.path]: editedContent }));
      setOpenFile(prev => prev ? { ...prev, content: editedContent } : null);
      onChanged();
      toast.success('File updated. Its code index is refreshing; final Save will prepare the runtime.');
    } catch {
      toast.error('Failed to update the file.');
    }
  };

  const handleDownload = async () => {
    const zip = new JSZip();
    for (const filePath of paths) {
      const edited = editedFiles[filePath];
      if (edited !== undefined) {
        zip.file(filePath, edited);
      } else {
        try {
          const content = await recruiterService.getProjectFileContent(projectId, filePath);
          zip.file(filePath, content);
        } catch { /* skip binary */ }
      }
    }
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'starter-files.zip';
    a.click(); URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="admin-file-explorer">
        <div className="admin-vsc-row admin-vsc-row--root">
          <button className="admin-vsc-tree-toggle" onClick={() => setRootExpanded(!rootExpanded)}>
            {rootExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            <span className="admin-vsc-root-label">UPLOADED FOLDER</span>
            <span className="admin-vsc-badge">
              {paths.length < totalFiles
                ? `${paths.length} of ${totalFiles} files`
                : `${totalFiles} files`}
            </span>
          </button>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button
              className="admin-vsc-del admin-vsc-dl-btn"
              title={hasMore
                ? 'Load all files before downloading the complete archive'
                : 'Download all files as zip'}
              disabled={hasMore}
              onClick={handleDownload}
            >
              <Download size={12} /> Download
            </button>
            <button
              className="admin-vsc-del admin-vsc-del--danger"
              title={hasMore
                ? 'Load all files before deleting the complete archive'
                : 'Delete all uploaded files'}
              disabled={hasMore}
              onClick={() => { if (confirm('Delete all uploaded files?')) onDelete(paths); }}
            ><Trash2 size={12} /> Delete All</button>
          </div>
        </div>
        {rootExpanded && <div>{tree.children.map((child) =>
          <TreeNode key={child.path} node={child} depth={1} allPaths={paths} onDelete={onDelete} onOpen={handleOpen} />
        )}
          {hasMore && onLoadMore && (
            <button
              type="button"
              className="vsc-explorer-load-more"
              disabled={loadingMore}
              onClick={onLoadMore}
            >
              {loadingMore ? 'Loading files…' : 'Load more files'}
            </button>
          )}
        </div>}
      </div>

      {/* File viewer modal */}
      {openFile && (
        <div className="vsc-modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setOpenFile(null); }}>
          <div className="vsc-modal">
            <div className="vsc-modal-header">
              <span className="vsc-modal-title"><File size={14} style={{ color: '#7ec8e3' }} /> {openFile.name}</span>
              <span className="vsc-modal-path">{openFile.path}</span>
              <div style={{ display: 'flex', gap: 8, marginLeft: 'auto', alignItems: 'center' }}>
                <button className="vsc-modal-save" onClick={handleSaveEdit}>Save Changes</button>
                <button className="vsc-modal-close" onClick={() => setOpenFile(null)}><X size={14} /></button>
              </div>
            </div>
            {openFile.loading ? (
              <div className="vsc-modal-loading">Loading…</div>
            ) : (
              <textarea
                className="vsc-modal-editor"
                value={editedContent}
                onChange={e => setEditedContent(e.target.value)}
                spellCheck={false}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
};

/* ── types ── */
type TestType = 'http' | 'command' | 'file_exists';
interface TC {
  id: string; name: string; type: TestType;
  method?: string; endpoint?: string; expectedStatus?: number; expectedBodyContains?: string;
  command?: string; expectedExitCode?: number; path?: string; timeoutSeconds?: number;
  isPublic?: boolean;

  payloadType?: 'json' | 'string';
  payload?: string;
  expectedOutputType?: 'json' | 'string';
  expectedOutput?: string;
  expectedOutputMatchType?: 'contains' | 'exact';
  queryParams?: {key: string, value: string}[];
  requestParams?: {key: string, value: string}[];
}

type Param = { key: string; value: string };

const DIRECTORY_INPUT_PROPS: React.InputHTMLAttributes<HTMLInputElement> & {
  directory: string;
  webkitdirectory: string;
} = {
  directory: '',
  webkitdirectory: '',
};

const emptyTC = (): TC => ({
  id: `tc_${Date.now()}`, name: '', type: 'http',
  method: 'GET', endpoint: 'http://localhost:3000/',
  expectedStatus: 200, expectedBodyContains: '',
  command: '', expectedExitCode: 0, path: '', timeoutSeconds: 30,
  isPublic: true,
  payloadType: 'json', payload: '',
  expectedOutputType: 'json', expectedOutput: '', expectedOutputMatchType: 'contains',
  queryParams: [], requestParams: [],
});

const TYPE_META = {
  http:        { label: 'HTTP',        icon: <Globe size={13}/>,       cls: 'ps-type--http' },
  command:     { label: 'Command',     icon: <Terminal size={13}/>,    cls: 'ps-type--cmd'  },
  file_exists: { label: 'File Exists', icon: <FileSearch size={13}/>, cls: 'ps-type--file' },
};

/* ── tabs ── */
type Tab = 'info' | 'testcases' | 'files' | 'candidates' | 'results' | 'ai';
type DraftSaveState = 'idle' | 'saving' | 'saved' | 'error';

function normalizeProjectSettingsTab(tab: unknown): Tab {
  if (tab === 'resources') return 'ai';
  if (
    tab === 'info'
    || tab === 'testcases'
    || tab === 'files'
    || tab === 'candidates'
    || tab === 'results'
    || tab === 'ai'
  ) {
    return tab;
  }
  return 'info';
}

const emptyTemplate = (): Partial<Project> => ({
  name: '', description: '', readme: '',
  difficulty: 'MEDIUM', category: 'backend', languages: [],
  tags: [], dockerFilePath: 'Dockerfile',
  estimatedMinutes: 45,
  testCases: {},
});

type ChallengeDraftForm = Partial<Pick<
  Project,
  | 'name'
  | 'description'
  | 'readme'
  | 'difficulty'
  | 'category'
  | 'languages'
  | 'dockerFilePath'
  | 'estimatedMinutes'
  | 'status'
>>;

type RecruiterChallengeDraft = {
  version: 1;
  savedAt: string;
  form: ChallengeDraftForm;
  tags: string[];
  tagInput: string;
  testCases: TC[];
};

type ChallengeInteractionDraft = {
  activeTab: Tab;
  inviteEmail: string;
  editingTC: TC | null;
  showDrawer: boolean;
  isLlmModalOpen: boolean;
  editingLlmOptionIndex: number | null;
};

const CHALLENGE_DRAFT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const UNTITLED_CHALLENGE_NAME = 'Untitled Challenge';

function clearChallengeDraft(storageKey: string | null) {
  if (!storageKey || typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Browser storage can be unavailable in hardened/private contexts.
  }
}

function challengeDraftContent(
  form: Partial<Project>,
  tags: string[],
  tagInput: string,
  testCases: TC[],
): Omit<RecruiterChallengeDraft, 'version' | 'savedAt'> {
  return {
    form: {
      name: form.name,
      description: form.description,
      readme: form.readme,
      difficulty: form.difficulty,
      category: form.category,
      languages: [...(form.languages || [])],
      dockerFilePath: form.dockerFilePath,
      estimatedMinutes: form.estimatedMinutes,
      status: form.status,
    },
    tags: [...tags],
    tagInput,
    testCases: testCases.map(testCase => ({
      ...testCase,
      queryParams: testCase.queryParams?.map(param => ({ ...param })),
      requestParams: testCase.requestParams?.map(param => ({ ...param })),
    })),
  };
}

function readChallengeDraft(
  storageKey: string | null,
): RecruiterChallengeDraft | null {
  if (!storageKey || typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) return null;
    const draft = JSON.parse(stored) as RecruiterChallengeDraft;
    const savedAt = Date.parse(draft.savedAt);
    if (
      draft.version !== 1
      || !draft.form
      || !Array.isArray(draft.tags)
      || !Array.isArray(draft.testCases)
      || !Number.isFinite(savedAt)
      || Date.now() - savedAt > CHALLENGE_DRAFT_MAX_AGE_MS
    ) {
      clearChallengeDraft(storageKey);
      return null;
    }
    return draft;
  } catch {
    clearChallengeDraft(storageKey);
    return null;
  }
}

function challengeDraftSignature(
  content: Omit<RecruiterChallengeDraft, 'version' | 'savedAt'>,
) {
  return JSON.stringify(content);
}

function serverDraftPayload(
  form: Partial<Project>,
  tags: string[],
  testCases: TC[],
  environmentFile?: string,
): ProjectSavePayload {
  return {
    name: form.name?.trim()
      ? form.name
      : UNTITLED_CHALLENGE_NAME,
    description: form.description || '',
    readme: form.readme || '',
    difficulty: form.difficulty || 'MEDIUM',
    tags: normalizeChallengeTags(tags),
    languages: [...(form.languages || [])],
    category: form.category || 'backend',
    dockerFilePath: form.dockerFilePath || 'Dockerfile',
    estimatedMinutes: form.estimatedMinutes || 45,
    testCases: Object.fromEntries(testCases.map(testCase => [
      testCase.id,
      testCase,
    ])),
    llmOptions: form.llmOptions || [],
    status: 'DRAFT',
    ...(environmentFile !== undefined ? { environmentFile } : {}),
  };
}

function serverDraftSignature(payload: ProjectSavePayload) {
  return JSON.stringify(payload);
}


const ParamBuilder = ({
  label,
  params,
  onChange,
}: {
  label: string;
  params: Param[];
  onChange: (params: Param[]) => void;
}) => {
  return (
    <div className="ps-field ps-param-builder">
      <label className="ps-label">{label}</label>
      {params.map((p, i) => (
        <div key={i} className="ps-param-row">
          <input className="ps-input" placeholder="Key" value={p.key} onChange={e => onChange(params.map((param, index) => index === i ? { ...param, key: e.target.value } : param))} />
          <input className="ps-input" placeholder="Value" value={p.value} onChange={e => onChange(params.map((param, index) => index === i ? { ...param, value: e.target.value } : param))} />
          <button
            type="button"
            className="ps-tc-btn ps-tc-btn--danger ps-param-remove"
            onClick={() => {
              const newP = params.filter((_, idx) => idx !== i);
              onChange(newP);
            }}
            aria-label={`Remove ${label.toLowerCase()} row ${i + 1}`}
          >
            <Trash2 size={14}/>
          </button>
        </div>
      ))}
      <button
        type="button"
        className="ps-add-btn ps-add-btn--inline"
        onClick={() => onChange([...params, { key: '', value: '' }])}
      >
        <Plus size={14}/> Add {label}
      </button>
    </div>
  );
};

export default function ProjectSettings() {
  const { id }   = useParams<{ id: string }>();
  const isNew    = id === 'new';
  const navigate = useNavigate();
  const { branding, logoUrl } = useRecruiterBranding();
  const [failedBrandLogoUrl, setFailedBrandLogoUrl] =
    useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const recruiterId = useAuthStore((state) => state.user?.role === 'RECRUITER' ? state.user.id : '');
  const challengeDraftKey = recruiterId
    ? `mutex:recruiter-challenge-draft:${recruiterId}:${id || 'new'}`
    : null;
  const [initialChallengeDraft] = useState(
    () => isNew ? readChallengeDraft(challengeDraftKey) : null,
  );
  const challengeInteractionDraftKey = challengeDraftKey
    ? `${challengeDraftKey}:inputs`
    : null;
  const [initialInteractionDraft] = useState(() => readReloadDraft<ChallengeInteractionDraft>(
    challengeInteractionDraftKey,
    {
      activeTab: 'info',
      inviteEmail: '',
      editingTC: null,
      showDrawer: false,
      isLlmModalOpen: false,
      editingLlmOptionIndex: null,
    },
  ));
  const [form, setForm] = useState<Partial<Project>>(() => ({
    ...emptyTemplate(),
    ...(initialChallengeDraft?.form || {}),
  }));
  const [draftSaveState, setDraftSaveState] =
    useState<DraftSaveState>('idle');
  const [draftSaveRetryNonce, setDraftSaveRetryNonce] = useState(0);
  const persistedProjectStatusRef =
    useRef<Project['status']>('DRAFT');
  const lastQueuedServerDraftSignatureRef =
    useRef<string | null>(null);
  const lastPersistedServerDraftSignatureRef =
    useRef<string | null>(null);
  const draftSaveChainRef = useRef<Promise<void>>(Promise.resolve());
  const finalSaveInProgressRef = useRef(false);
  const componentMountedRef = useRef(true);
  const [activeTab, setTab]     = useState<Tab>(() => (
    searchParams.get('tab') === 'candidates'
      || searchParams.get('tab') === 'results'
      ? searchParams.get('tab') as 'candidates' | 'results'
      : normalizeProjectSettingsTab(initialInteractionDraft.activeTab)
  ));
  const [saving, setSaving]     = useState(false);
  const [retryingIndexing, setRetryingIndexing] = useState(false);
  const [leavingSettings, setLeavingSettings] = useState(false);
  const [loading, setLoading]   = useState(!isNew);
  const [inviteEmail, setInviteEmail] = useState(
    initialInteractionDraft.inviteEmail,
  );
  const [inviting, setInviting] = useState(false);
  const [resendingCandidateEmail, setResendingCandidateEmail] = useState<string | null>(null);
  const [viewingCandidate, setViewingCandidate] = useState<{
    email: string;
    mode: 'live' | 'recording' | 'no-recording';
  } | null>(null);
  const [resolvingViewerEmail, setResolvingViewerEmail] = useState<string | null>(null);
  const [revokingCandidateEmail, setRevokingCandidateEmail] =
    useState<string | null>(null);
  const revokingCandidateEmailRef = useRef<string | null>(null);

  // Test case drawer
  const [testCases, setTestCases] = useState<TC[]>(
    () => initialChallengeDraft?.testCases || [],
  );
  const [candidatesPage, setCandidatesPage] =
    useState<PageResponse<ProjectAccess>>(emptyPage());
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [candidatesError, setCandidatesError] = useState<string | null>(null);
  const candidateTable = useServerTable({
    initialSortBy: 'invitedAt',
    initialSortDirection: 'desc',
  });
  const candidates = candidatesPage.items;
  const [isLlmModalOpen, setIsLlmModalOpen] = useState(
    initialInteractionDraft.isLlmModalOpen,
  );
  const [editingLlmOptionIndex, setEditingLlmOptionIndex] = useState<
    number | null
  >(initialInteractionDraft.editingLlmOptionIndex ?? null);
  const [editingLlmApiKey, setEditingLlmApiKey] =
    useState<string | null>(null);
  const [loadingLlmCredentialId, setLoadingLlmCredentialId] =
    useState<string | null>(null);
  const [activeChatCandidate, setActiveChatCandidate] = useState<string | null>(() => (
    searchParams.get('chat') === '1'
      ? searchParams.get('candidate')
      : null
  ));
  const [commandApprovals, setCommandApprovals] = useState<CommandApprovalRequest[]>([]);
  const [decidingCommandSessionId, setDecidingCommandSessionId] = useState<string | null>(null);
  const resolvedCommandApprovalsRef = useRef(new Set<string>());
  const [editingTC, setEditingTC] = useState<TC | null>(
    initialInteractionDraft.editingTC,
  );
  const [showDrawer, setShowDrawer] = useState(
    initialInteractionDraft.showDrawer
      && Boolean(initialInteractionDraft.editingTC),
  );
  const [savingTC, setSavingTC]     = useState(false);
  const clearChallengeInteractionDraft = useReloadDraft<ChallengeInteractionDraft>(
    challengeInteractionDraftKey,
    {
      activeTab,
      inviteEmail,
      editingTC,
      showDrawer,
      isLlmModalOpen,
      editingLlmOptionIndex,
    },
  );

  useEffect(() => {
    if (
      !isLlmModalOpen
      || editingLlmOptionIndex === null
      || editingLlmApiKey !== null
    ) {
      return;
    }

    const option = form.llmOptions?.[editingLlmOptionIndex];
    if (!option) return;
    if (option.apiKey) return;
    if (!option.credentialConfigured || !option.id || !form.id) return;

    let cancelled = false;
    void recruiterService.getLlmCredential(form.id, option.id)
      .then((apiKey) => {
        if (!cancelled) {
          setEditingLlmApiKey(apiKey);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setIsLlmModalOpen(false);
          setEditingLlmOptionIndex(null);
          toast.error(getApiErrorMessage(
            error,
            'The saved API key could not be loaded.',
          ));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    editingLlmApiKey,
    editingLlmOptionIndex,
    form.id,
    form.llmOptions,
    isLlmModalOpen,
  ]);

  const [tags, setTags] = useState<string[]>(
    () => normalizeChallengeTags(initialChallengeDraft?.tags || []),
  );
  const [tagInput, setTagInput] = useState(
    initialChallengeDraft?.tagInput || '',
  );
  const lastChallengeDraftSignatureRef = useRef(
    challengeDraftSignature(challengeDraftContent(
      form,
      tags,
      tagInput,
      testCases,
    )),
  );
  const [fileTree, setFileTree] = useState<string[]>([]);
  const [fileTreePage, setFileTreePage] = useState<PageResponse<string>>(
    emptyPage(100),
  );
  const [moreFilesLoading, setMoreFilesLoading] = useState(false);
  const [directoryInputKey, setDirectoryInputKey] = useState(0);
  const [environmentDraft, setEnvironmentDraft] = useState('');
  const [environmentDirty, setEnvironmentDirty] = useState(false);
  const [showEnvironmentValues, setShowEnvironmentValues] = useState(false);

  useEffect(() => {
    componentMountedRef.current = true;
    return () => {
      componentMountedRef.current = false;
    };
  }, []);

  const loadCandidates = useCallback(async (projectId: string) => {
    setCandidatesLoading(true);
    setCandidatesError(null);
    try {
      const page = await recruiterService.getCandidates(
        projectId,
        candidateTable.request,
      );
      setCandidatesPage(page);
      candidateTable.controls.setPageWithinTotal(page.totalPages);
    } catch (error: unknown) {
      setCandidatesError(getApiErrorMessage(error, 'Candidate statuses could not be loaded.'));
    } finally {
      setCandidatesLoading(false);
    }
  }, [candidateTable.controls, candidateTable.request]);

  useEffect(() => {
    if (!isNew && id) {
      Promise.all([
        recruiterService.getProject(id),
        recruiterService.getProjectFileTree(id)
          .catch(() => emptyPage<string>(100)),
      ]).then(([t, tree]) => {
        const storedDraft = readChallengeDraft(challengeDraftKey);
        const serverUpdatedAt = Date.parse(t.updatedAt || '');
        const draftSavedAt = Date.parse(storedDraft?.savedAt || '');
        const restoredDraft = storedDraft
          && (
            !Number.isFinite(serverUpdatedAt)
            || draftSavedAt > serverUpdatedAt
          )
          ? storedDraft
          : null;
        if (storedDraft && !restoredDraft && challengeDraftKey) {
          clearChallengeDraft(challengeDraftKey);
        }
        const serverForm = {
          ...emptyTemplate(),
          ...t,
          llmOptions: t.llmOptions?.map(option => ({
            ...option,
            capabilities: normalizeLlmCapabilities(option.capabilities),
          })),
        };
        const restoredForm = {
          ...serverForm,
          ...(restoredDraft?.form || {}),
        };
        const serverTags = normalizeChallengeTags(t.tags || []);
        const restoredTags = normalizeChallengeTags(
          restoredDraft?.tags || serverTags,
        );
        const restoredTagInput = restoredDraft?.tagInput || '';
        const serverTestCases = Object.values(t.testCases || {}) as TC[];
        const restoredTestCases = restoredDraft?.testCases
          || serverTestCases;
        const persistedDraftSignature = serverDraftSignature(
          serverDraftPayload(
            serverForm,
            serverTags,
            serverTestCases,
          ),
        );
        persistedProjectStatusRef.current = t.status;
        lastQueuedServerDraftSignatureRef.current =
          persistedDraftSignature;
        lastPersistedServerDraftSignatureRef.current =
          persistedDraftSignature;
        setDraftSaveState(t.status === 'DRAFT' ? 'saved' : 'idle');
        lastChallengeDraftSignatureRef.current = challengeDraftSignature(
          challengeDraftContent(
            restoredForm,
            restoredTags,
            restoredTagInput,
            restoredTestCases,
          ),
        );
        setForm({
          ...restoredForm,
        });
        setTags(restoredTags);
        setTagInput(restoredTagInput);
        setTestCases(restoredTestCases);
        setFileTree(tree.items);
        setFileTreePage(tree);
        setEnvironmentDraft('');
        setEnvironmentDirty(false);
        setShowEnvironmentValues(false);
        setLoading(false);
      }).catch(() => { toast.error('Challenge not found'); navigate('/recruiter'); });
    }
  }, [challengeDraftKey, id, isNew, navigate]);

  useEffect(() => {
    if (!challengeDraftKey || loading) return undefined;
    const timer = window.setTimeout(() => {
      const content = challengeDraftContent(
        form,
        tags,
        tagInput,
        testCases,
      );
      const signature = challengeDraftSignature(content);
      if (signature === lastChallengeDraftSignatureRef.current) return;
      try {
        window.localStorage.setItem(
          challengeDraftKey,
          JSON.stringify({
            version: 1,
            savedAt: new Date().toISOString(),
            ...content,
          } satisfies RecruiterChallengeDraft),
        );
        lastChallengeDraftSignatureRef.current = signature;
      } catch {
        // Draft persistence is best-effort; normal server saves still work.
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [
    challengeDraftKey,
    form,
    loading,
    tagInput,
    tags,
    testCases,
  ]);

  const loadMoreProjectFiles = useCallback(async () => {
    const projectId = form.id || id;
    if (!projectId || fileTreePage.last || moreFilesLoading) return;
    setMoreFilesLoading(true);
    try {
      const nextPage = await recruiterService.getProjectFileTree(projectId, {
        page: fileTreePage.page + 1,
        size: fileTreePage.size || 100,
      });
      setFileTree(current => [
        ...current,
        ...nextPage.items.filter(path => !current.includes(path)),
      ]);
      setFileTreePage(nextPage);
    } catch (error) {
      toast.error(getApiErrorMessage(
        error,
        'More challenge files could not be loaded.',
      ));
    } finally {
      setMoreFilesLoading(false);
    }
  }, [
    fileTreePage,
    form.id,
    id,
    moreFilesLoading,
  ]);

  useEffect(() => {
    if (
      (activeTab !== 'candidates' && activeTab !== 'results')
      || isNew
      || !id
    ) return undefined;
    const timer = window.setTimeout(() => {
      void loadCandidates(id);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [activeTab, id, isNew, loadCandidates]);

  useEffect(() => {
    if (
      (activeTab !== 'candidates' && activeTab !== 'results')
      || !id
      || isNew
    ) return;

    const candidateStatusTimer = window.setInterval(() => {
      void loadCandidates(id);
    }, 10_000);

    return () => window.clearInterval(candidateStatusTimer);
  }, [activeTab, id, isNew, loadCandidates]);

  useEffect(() => {
    const preparationInProgress = form.indexingStatus === 'IN_PROGRESS'
      || form.imageStatus === 'BUILDING';
    if (!id || isNew || !preparationInProgress) return;

    let cancelled = false;
    let pollTimer: number | undefined;

    const pollIndexingStatus = async () => {
      try {
        const project = await recruiterService.getProject(id);
        if (cancelled) return;

        const nextStatus = project.indexingStatus;
        const nextIndexedChunkCount = project.indexedChunkCount;
        const nextImageStatus = project.imageStatus;
        setForm((current) => (
          current.indexingStatus === nextStatus
            && current.indexedChunkCount === nextIndexedChunkCount
            && current.imageStatus === nextImageStatus
            ? current
            : {
                ...current,
                indexingStatus: nextStatus,
                indexedChunkCount: nextIndexedChunkCount,
                imageStatus: nextImageStatus,
                currentImageId: project.currentImageId,
              }
        ));

        if (
          nextStatus === 'COMPLETED'
          && (nextIndexedChunkCount ?? 0) > 0
          && nextImageStatus !== 'BUILDING'
        ) {
          toast.success(
            project.projectArchiveKey && nextImageStatus !== 'READY'
              ? 'Code index is ready. Use the final Save to prepare the runtime.'
              : 'Challenge preparation is ready.',
          );
          return;
        }
        if (nextStatus === 'FAILED' || nextImageStatus === 'FAILED') {
          toast.error('Challenge preparation failed. Check code indexing and the Dockerfile, then save again.');
          return;
        }
      } catch {
        // A transient refresh error should not unblock the page while indexing continues.
      }

      if (!cancelled) {
        pollTimer = window.setTimeout(pollIndexingStatus, 1500);
      }
    };

    pollTimer = window.setTimeout(pollIndexingStatus, 1500);

    return () => {
      cancelled = true;
      if (pollTimer !== undefined) window.clearTimeout(pollTimer);
    };
  }, [form.imageStatus, form.indexingStatus, id, isNew]);

  useEffect(() => {
    if (!id || isNew) return;

    let cancelled = false;
    let pollTimer: number | undefined;
    resolvedCommandApprovalsRef.current.clear();

    const pollCommandApprovals = async () => {
      try {
        const pending = (
          await terminalApprovalService.getPending(id)
        ).items;
        if (cancelled) return;
        const visiblePending = pending.filter(request => (
          !resolvedCommandApprovalsRef.current.has(
            `${request.sessionId}:${request.requestedAt}`,
          )
        ));

        setCommandApprovals(visiblePending);
      } catch {
        // Keep the last visible requests during a transient polling failure.
      } finally {
        if (!cancelled) {
          pollTimer = window.setTimeout(pollCommandApprovals, 2000);
        }
      }
    };

    void pollCommandApprovals();
    return () => {
      cancelled = true;
      if (pollTimer !== undefined) window.clearTimeout(pollTimer);
    };
  }, [id, isNew]);

  const handleCommandDecision = useCallback(async (
    sessionId: string,
    approved: boolean,
  ) => {
    if (decidingCommandSessionId) return;
    const request = commandApprovals.find(
      commandApproval => commandApproval.sessionId === sessionId,
    );
    setDecidingCommandSessionId(sessionId);
    try {
      await terminalApprovalService.respond(sessionId, approved);
      if (request) {
        resolvedCommandApprovalsRef.current.add(
          `${request.sessionId}:${request.requestedAt}`,
        );
      }
      setCommandApprovals(current => current.filter(
        request => request.sessionId !== sessionId,
      ));
      toast.success(approved ? 'Command approved' : 'Command rejected');
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(
        error,
        'The command decision could not be applied.',
      ));
      if (id && !isNew) {
        try {
          setCommandApprovals(
            (await terminalApprovalService.getPending(id)).items,
          );
        } catch {
          // Preserve the decision error if the follow-up refresh also fails.
        }
      }
    } finally {
      setDecidingCommandSessionId(null);
    }
  }, [commandApprovals, decidingCommandSessionId, id, isNew]);

  const addTags = useCallback((values: string[]) => {
    setTags(current => normalizeChallengeTags([...current, ...values]));
  }, []);

  const commitTagInput = useCallback(() => {
    if (!tagInput.trim()) return;
    addTags([tagInput]);
    setTagInput('');
  }, [addTags, tagInput]);

  const challengeTags = () => normalizeChallengeTags([
    ...tags,
    tagInput,
  ]);

  const projectPayload = (
    status: 'DRAFT' | 'ACTIVE' = form.status === 'ACTIVE' ? 'ACTIVE' : 'DRAFT',
  ) => {
    const payload = {
      ...form,
      tags: challengeTags(),
      testCases: Object.fromEntries(testCases.map(t => [t.id, t])),
      status,
      ...(environmentDirty ? { environmentFile: environmentDraft } : {}),
    };
    return payload;
  };

  const draftAutosavePayload = useMemo(
    () => serverDraftPayload(
      form,
      tags,
      testCases,
      environmentDirty ? environmentDraft : undefined,
    ),
    [
      environmentDirty,
      environmentDraft,
      form,
      tags,
      testCases,
    ],
  );
  const draftAutosaveSignature = useMemo(
    () => serverDraftSignature(draftAutosavePayload),
    [draftAutosavePayload],
  );

  const saveReloadDraftImmediately = useCallback(() => {
    if (!challengeDraftKey) return;
    const content = challengeDraftContent(
      form,
      tags,
      tagInput,
      testCases,
    );
    try {
      window.localStorage.setItem(
        challengeDraftKey,
        JSON.stringify({
          version: 1,
          savedAt: new Date().toISOString(),
          ...content,
        } satisfies RecruiterChallengeDraft),
      );
      lastChallengeDraftSignatureRef.current =
        challengeDraftSignature(content);
    } catch {
      // The server draft remains the primary recovery path.
    }
  }, [
    challengeDraftKey,
    form,
    tagInput,
    tags,
    testCases,
  ]);

  useEffect(() => {
    const projectId = form.id || (!isNew ? id : undefined);
    if (
      !projectId
      || loading
      || saving
      || finalSaveInProgressRef.current
      || persistedProjectStatusRef.current !== 'DRAFT'
      || draftAutosaveSignature
        === lastQueuedServerDraftSignatureRef.current
    ) {
      return undefined;
    }

    const queuedPayload = draftAutosavePayload;
    const queuedSignature = draftAutosaveSignature;
    const timer = window.setTimeout(() => {
      if (finalSaveInProgressRef.current) return;

      lastQueuedServerDraftSignatureRef.current = queuedSignature;
      setDraftSaveState('saving');
      draftSaveChainRef.current = draftSaveChainRef.current
        .catch(() => undefined)
        .then(async () => {
          const updated = await recruiterService.updateProject(
            projectId,
            queuedPayload,
          );
          lastPersistedServerDraftSignatureRef.current =
            queuedSignature;
          if (!componentMountedRef.current) return;
          setForm(current => ({
            ...current,
            updatedAt: updated.updatedAt,
            environmentConfigured: updated.environmentConfigured,
            imageStatus: updated.imageStatus,
          }));
          if (
            lastQueuedServerDraftSignatureRef.current
            === queuedSignature
          ) {
            setDraftSaveState('saved');
          }
        })
        .catch(() => {
          if (
            lastQueuedServerDraftSignatureRef.current
            === queuedSignature
          ) {
            lastQueuedServerDraftSignatureRef.current =
              lastPersistedServerDraftSignatureRef.current;
            if (componentMountedRef.current) {
              setDraftSaveState('error');
            }
          }
        });
    }, 900);

    return () => window.clearTimeout(timer);
  }, [
    draftAutosavePayload,
    draftAutosaveSignature,
    draftSaveRetryNonce,
    form.id,
    id,
    isNew,
    loading,
    saving,
  ]);

  const retryDraftSave = () => {
    lastQueuedServerDraftSignatureRef.current =
      lastPersistedServerDraftSignatureRef.current;
    setDraftSaveState('idle');
    setDraftSaveRetryNonce(current => current + 1);
  };

  const handleBackToChallenges = async () => {
    if (leavingSettings) return;
    saveReloadDraftImmediately();

    const projectId = form.id || (!isNew ? id : undefined);
    if (
      !projectId
      || persistedProjectStatusRef.current !== 'DRAFT'
    ) {
      navigate('/recruiter');
      return;
    }

    setLeavingSettings(true);
    finalSaveInProgressRef.current = true;
    setDraftSaveState('saving');
    try {
      await draftSaveChainRef.current.catch(() => undefined);
      if (
        draftAutosaveSignature
        !== lastPersistedServerDraftSignatureRef.current
      ) {
        await recruiterService.updateProject(
          projectId,
          draftAutosavePayload,
        );
        lastQueuedServerDraftSignatureRef.current =
          draftAutosaveSignature;
        lastPersistedServerDraftSignatureRef.current =
          draftAutosaveSignature;
      }
      setDraftSaveState('saved');
    } catch (error: unknown) {
      setDraftSaveState('error');
      toast.error(getApiErrorMessage(
        error,
        'The latest changes are saved in this browser and can be retried when you reopen the draft.',
      ));
    } finally {
      navigate('/recruiter');
    }
  };

  const hasUsableCodeIndex = form.indexingStatus === 'COMPLETED'
    && (form.indexedChunkCount ?? 0) > 0;

  const activationRequirementsMet = () => Boolean(
    form.name?.trim()
    && form.description?.trim()
    && form.readme?.trim()
    && form.difficulty
    && form.category
    && form.estimatedMinutes
    && challengeTags().length > 0
    && fileTree.length > 0
    && testCases.length > 0
    && hasUsableCodeIndex
  );

  const createDraftIdentity = async () => {
    if (form.id) return form.id;
    if (!form.name?.trim()) {
      toast.error('Please enter a Challenge Name first');
      return null;
    }
    const created = await recruiterService.createProject(projectPayload('DRAFT'));
    const savedTags = normalizeChallengeTags(
      created.tags || challengeTags(),
    );
    const persistedDraftSignature = serverDraftSignature(
      serverDraftPayload(created, savedTags, testCases),
    );
    persistedProjectStatusRef.current = 'DRAFT';
    lastQueuedServerDraftSignatureRef.current =
      persistedDraftSignature;
    lastPersistedServerDraftSignatureRef.current =
      persistedDraftSignature;
    setDraftSaveState('saved');
    lastChallengeDraftSignatureRef.current = challengeDraftSignature(
      challengeDraftContent(created, savedTags, '', testCases),
    );
    if (challengeDraftKey) {
      clearChallengeDraft(challengeDraftKey);
    }
    setForm(created);
    setTags(savedTags);
    setTagInput('');
    clearChallengeInteractionDraft();
    if (environmentDirty) {
      setEnvironmentDraft('');
      setEnvironmentDirty(false);
      setShowEnvironmentValues(false);
    }
    navigate(`/recruiter/projects/${created.id}/settings`, { replace: true });
    return created.id;
  };

  /* ── Navigation stores only the initial draft identity; it never prepares Docker. ── */
  const handleTabSwitch = async (newTab: Tab) => {
    if (newTab !== 'info' && !form.id) {
      try {
        const projectId = await createDraftIdentity();
        if (!projectId) return;
      } catch (error: unknown) {
        toast.error(getApiErrorMessage(error, 'Could not start the challenge draft'));
        return;
      }
    }
    const projectId = form.id || (id !== 'new' ? id : undefined);
    if (
      (newTab === 'candidates' || newTab === 'results')
      && projectId
    ) {
      void loadCandidates(projectId);
    }
    setTab(newTab);
  };

  /* ── The final-page save is the only wizard action that prepares Docker. ── */
  const handleFinalSave = async () => {
    if (!form.name?.trim()) { toast.error('Name is required'); return; }
    if (form.status === 'ACTIVE' && !activationRequirementsMet()) {
      toast.error(
        'Please fill all mandatory fields (including Starter Files & Test Cases) before saving an active challenge',
        { duration: 4000 },
      );
      return;
    }
    finalSaveInProgressRef.current = true;
    setSaving(true);
    try {
      await draftSaveChainRef.current.catch(() => undefined);
      let currentId = form.id || (id !== 'new' ? id : undefined);
      if (!currentId) {
        currentId = await createDraftIdentity() || undefined;
      }
      if (!currentId) return;

      const updated = await recruiterService.finalizeProject(
        currentId,
        projectPayload(),
      );
      const savedTags = normalizeChallengeTags(
        updated.tags || challengeTags(),
      );
      const persistedDraftSignature = serverDraftSignature(
        serverDraftPayload(updated, savedTags, testCases),
      );
      persistedProjectStatusRef.current = updated.status;
      lastQueuedServerDraftSignatureRef.current =
        persistedDraftSignature;
      lastPersistedServerDraftSignatureRef.current =
        persistedDraftSignature;
      setDraftSaveState(
        updated.status === 'DRAFT' ? 'saved' : 'idle',
      );
      lastChallengeDraftSignatureRef.current = challengeDraftSignature(
        challengeDraftContent(updated, savedTags, '', testCases),
      );
      if (challengeDraftKey) {
        clearChallengeDraft(challengeDraftKey);
      }
      setForm(updated);
      setTags(savedTags);
      setTagInput('');
      if (environmentDirty) {
        setEnvironmentDraft('');
        setEnvironmentDirty(false);
        setShowEnvironmentValues(false);
      }
      toast.success(
        updated.status === 'ACTIVE'
          ? 'Challenge saved. The prepared runtime will be used for new candidates.'
          : 'Draft saved and its runtime prepared.',
      );
      if (id === 'new') {
        navigate(`/recruiter/projects/${updated.id}/settings`, { replace: true });
      }
    } catch (error: unknown) {
      const currentId = form.id || (id !== 'new' ? id : undefined);
      if (currentId) {
        try {
          const latest = await recruiterService.getProject(currentId);
          setForm(current => ({
            ...current,
            indexingStatus: latest.indexingStatus,
            indexedChunkCount: latest.indexedChunkCount,
            imageStatus: latest.imageStatus,
            currentImageId: latest.currentImageId,
          }));
        } catch {
          // Preserve the final-save error when the status refresh also fails.
        }
      }
      toast.error(getApiErrorMessage(error, 'Failed to save and prepare the challenge'));
    } finally {
      finalSaveInProgressRef.current = false;
      setSaving(false);
    }
  };

  const handleRetryIndexing = async () => {
    const projectId = form.id || (!isNew ? id : undefined);
    if (!projectId || retryingIndexing) return;

    setRetryingIndexing(true);
    try {
      const updated = await recruiterService.startProjectIndexing(projectId);
      setForm(current => ({
        ...current,
        indexingStatus: updated.indexingStatus,
        indexedChunkCount: updated.indexedChunkCount,
      }));
      toast.success('Indexing restarted using the existing starter files.');
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(
        error,
        'Code indexing could not be restarted.',
      ));
    } finally {
      setRetryingIndexing(false);
    }
  };

  /* ── Activation is local until the final-page save. ── */
  const handleToggleActivation = () => {
    const isActivating = form.status !== 'ACTIVE';

    if (isActivating && !hasUsableCodeIndex) {
      toast.error(
        `${form.name?.trim() || 'This challenge'} can be activated after its code embeddings and index are ready.`,
        { duration: 4000 },
      );
      return;
    }

    if (isActivating && !activationRequirementsMet()) {
      toast.error(
        'Please fill all mandatory fields (including Starter Files & Test Cases) to activate the challenge',
        { duration: 4000 },
      );
      return;
    }

    setForm(current => ({
      ...current,
      status: isActivating ? 'ACTIVE' : 'DRAFT',
    }));
    toast.success(
      isActivating
        ? 'Challenge marked active. Click Save on the final page to apply it.'
        : 'Challenge marked as draft. Click Save Draft on the final page to apply it.',
    );
  };
/* ── test case CRUD ── */
  const openNew  = () => { setEditingTC(emptyTC()); setShowDrawer(true); };
  const openEdit = (tc: TC) => { setEditingTC({ ...tc, queryParams: tc.queryParams || [], requestParams: tc.requestParams || [] }); setShowDrawer(true); };
  const closeDrawer = () => { setEditingTC(null); setShowDrawer(false); };

  const saveTC = async () => {
    if (!editingTC?.name.trim()) { toast.error('Test case name required'); return; }
    setSavingTC(true);
    try {
      const exists = testCases.find(t => t.id === editingTC.id);
      const updated = exists
        ? testCases.map(t => t.id === editingTC.id ? editingTC : t)
        : [...testCases, editingTC];
      setTestCases(updated);

      if (!isNew && id) {
        await recruiterService.saveTestCase(id, editingTC.id, editingTC);
      }
      toast.success(exists ? 'Test case updated' : 'Test case added');
      closeDrawer();
    } catch { toast.error('Failed to save test case'); }
    finally { setSavingTC(false); }
  };

  const deleteTC = async (tcId: string) => {
    const updated = testCases.filter(t => t.id !== tcId);
    setTestCases(updated);
    if (!isNew && id) {
      try { await recruiterService.deleteTestCase(id, tcId); }
      catch { toast.error('Failed to delete'); }
    }
    toast.success('Removed');
  };

  const handleRevokeAccess = async (email: string) => {
    if (!form.id || revokingCandidateEmailRef.current) return;

    revokingCandidateEmailRef.current = email;
    setRevokingCandidateEmail(email);
    try {
      await recruiterService.revokeAccess(form.id, email);
      await loadCandidates(form.id);
      toast.success('Access revoked');
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to revoke access'));
    } finally {
      revokingCandidateEmailRef.current = null;
      setRevokingCandidateEmail(null);
    }
  };

  const handleViewCandidate = async (candidate: ProjectAccess) => {
    if (!form.id || resolvingViewerEmail) return;

    setResolvingViewerEmail(candidate.userEmail);
    try {
      const currentCandidate = await recruiterService.getCandidate(
        form.id,
        candidate.userEmail,
      );
      const sessionIsLive = isCandidateSessionLive(currentCandidate);
      let mode: 'live' | 'recording' | 'no-recording' = sessionIsLive
        ? 'live'
        : 'no-recording';

      if (!sessionIsLive) {
        try {
          const recording = await recruiterService.getRecording(
            form.id,
            candidate.userEmail,
          );
          if (
            recording.status === 'COMPLETED'
            && Boolean(recording.id)
            && Boolean(recording.storageKey)
            && (recording.totalSizeBytes ?? 0) > 0
          ) {
            mode = 'recording';
          }
        } catch (error: unknown) {
          if (axios.isAxiosError(error) && error.response?.status === 404) {
            mode = 'no-recording';
          } else {
            throw error;
          }
        }
      }

      setActiveChatCandidate(null);
      setViewingCandidate({
        email: candidate.userEmail,
        mode,
      });
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, 'Could not load this candidate session.'),
      );
    } finally {
      setResolvingViewerEmail(null);
    }
  };

  const hasReadyRuntime = !form.projectArchiveKey || (
    form.imageStatus === 'READY'
    && Boolean(form.currentImageId)
  );
  const finalSaveActionLabel =
    form.status === 'ACTIVE' ? 'Save' : 'Save Draft';
  const challengeShareReady = hasUsableCodeIndex && hasReadyRuntime;
  const projectSetupStatus = !hasUsableCodeIndex
    ? {
        failed: form.indexingStatus === 'FAILED',
        busy: form.indexingStatus === 'IN_PROGRESS',
        message: form.indexingStatus === 'FAILED'
          ? form.projectArchiveKey
            ? 'Code indexing failed for the saved starter files. Retry indexing; re-upload only if the source files changed.'
            : 'Code indexing failed because no saved starter archive is available. Upload the starter files to retry.'
          : form.indexingStatus === 'IN_PROGRESS'
            ? `Project setup is running in the background. Creating code embeddings and the search index; Docker runtime preparation follows ${finalSaveActionLabel} on the final AI Settings page.`
            : `Project setup is incomplete. Upload starter files to start background embedding and indexing; ${finalSaveActionLabel} on the final AI Settings page prepares the Docker runtime.`,
        label: form.indexingStatus === 'FAILED'
          ? 'Setup needs attention'
          : 'Project setup in background',
      }
    : !hasReadyRuntime
      ? {
          failed: form.imageStatus === 'FAILED',
          busy: form.imageStatus === 'BUILDING',
          message: form.imageStatus === 'FAILED'
            ? `Embedding and indexing are ready, but Docker image creation failed. Correct the Dockerfile and select ${finalSaveActionLabel} again.`
            : form.imageStatus === 'BUILDING'
              ? 'Project setup is running in the background. Creating the Docker image and publishing the candidate runtime.'
              : `Embedding and indexing are ready. Select ${finalSaveActionLabel} on the final AI Settings page to create the Docker image; setup remains incomplete until the runtime is ready.`,
          label: form.imageStatus === 'FAILED'
            ? 'Setup needs attention'
            : form.imageStatus === 'BUILDING'
              ? 'Creating Docker image'
              : `${finalSaveActionLabel} required`,
        }
      : null;

  const deliverCandidateInvitation = async (email: string, clearInput: boolean) => {
    if (!form.id) return;
    try {
      if (!challengeShareReady) {
        toast.error(
          `A usable code index and prepared runtime are required. Finish the wizard and select ${finalSaveActionLabel} on the final AI Settings page.`,
          { id: 'invite' },
        );
        return;
      }

      const [invitedCandidate] = await recruiterService.inviteCandidates(form.id, [email]);
      if (!invitedCandidate) {
        throw new Error('Invitation response did not include candidate access');
      }

      candidateTable.controls.resetToFirstPage();
      await loadCandidates(form.id);
      if (clearInput) setInviteEmail('');
      setCandidatesError(null);
      if (invitedCandidate.status === 'SENDING') {
        toast('This invitation is already being sent.', { id: 'invite' });
      } else if (
        invitedCandidate.status === 'JOINED'
        || invitedCandidate.status === 'COMPLETED'
        || invitedCandidate.status === 'EXPIRED'
      ) {
        toast.error(
          invitedCandidate.status === 'COMPLETED'
            ? 'This candidate already completed the challenge.'
            : 'This candidate already started this challenge.',
          { id: 'invite' },
        );
      } else {
        toast.success(
          clearInput
            ? `${email} invited successfully`
            : `Secure interview link sent to ${email}`,
          { id: 'invite' },
        );
      }
    } catch (error: unknown) {
      try {
        const latestProject = await recruiterService.getProject(form.id);
        setForm((current) => ({
          ...current,
          indexingStatus: latestProject.indexingStatus,
          indexedChunkCount: latestProject.indexedChunkCount,
          imageStatus: latestProject.imageStatus,
          currentImageId: latestProject.currentImageId,
        }));
      } catch {
        // Preserve the original invitation error if status refresh also fails.
      }
      await loadCandidates(form.id);
      toast.error(getApiErrorMessage(error, 'Failed to invite candidate'), {
        id: 'invite',
      });
    }
  };

  const handleInviteCandidate = async () => {
    const email = inviteEmail.trim().toLowerCase();
    if (!email || inviting) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Please enter a valid email address');
      return;
    }
    if (!form.id) {
      toast.error('Please save the challenge before inviting candidates.', { id: 'invite' });
      return;
    }
    const existingCandidate = candidates.find(
      (candidate) => candidate.userEmail.toLowerCase() === email,
    );
    const canRetry = existingCandidate
      && ['DELIVERY_FAILED', 'LINK_UPDATE_REQUIRED'].includes(existingCandidate.status);
    if (existingCandidate && !canRetry) {
      toast.error('This candidate has already been invited');
      return;
    }

    setInviting(true);
    try {
      await deliverCandidateInvitation(email, true);
    } finally {
      setInviting(false);
    }
  };

  const handleSendSecureLink = async (email: string) => {
    if (resendingCandidateEmail || inviting) return;
    setResendingCandidateEmail(email);
    try {
      await deliverCandidateInvitation(email, false);
    } finally {
      setResendingCandidateEmail(null);
    }
  };

  const handleEditLlmOption = async (optionIndex: number) => {
    const option = form.llmOptions?.[optionIndex];
    if (!option) return;

    if (
      option.apiKey
      || !option.credentialConfigured
      || !option.id
      || !form.id
    ) {
      setEditingLlmApiKey(option.apiKey || null);
      setEditingLlmOptionIndex(optionIndex);
      setIsLlmModalOpen(true);
      return;
    }

    setLoadingLlmCredentialId(option.id);
    try {
      const apiKey = await recruiterService.getLlmCredential(
        form.id,
        option.id,
      );
      setEditingLlmApiKey(apiKey);
      setEditingLlmOptionIndex(optionIndex);
      setIsLlmModalOpen(true);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(
        error,
        'The saved API key could not be loaded.',
      ));
    } finally {
      setLoadingLlmCredentialId(null);
    }
  };

  if (loading) return <div className="ps-loading">Loading…</div>;

  const editingLlmOption = editingLlmOptionIndex === null
    ? undefined
    : form.llmOptions?.[editingLlmOptionIndex];
  const llmModalInitialConfig: LLMConfig | undefined = editingLlmOption
    ? {
        provider: normalizeLlmProviderForModal(editingLlmOption.provider),
        model: editingLlmOption.model,
        credentials: editingLlmApiKey || editingLlmOption.apiKey
          ? { apiKey: editingLlmApiKey || editingLlmOption.apiKey || '' }
          : {},
        capabilities: normalizeLlmCapabilities(
          editingLlmOption.capabilities,
        ),
        inputTokenLimit:
          editingLlmOption.inputTokenLimit || 131_072,
        outputTokenLimit:
          editingLlmOption.outputTokenLimit || 16_384,
        systemPrompt: editingLlmOption.systemPrompt || '',
        mcpConfig: editingLlmOption.mcpConfig || '',
        mcpServerId: editingLlmOption.mcpServerId || '',
        allowedTools: editingLlmOption.allowedTools || [],
        skillArchiveKey: editingLlmOption.skillArchiveKey,
        credentialConfigured: Boolean(
          editingLlmOption.id
          && editingLlmOption.credentialConfigured
        ),
        toolConnectionConfigured: Boolean(
          editingLlmOption.id
          && editingLlmOption.toolConnectionConfigured
        ),
      }
    : undefined;
  const llmCredentialPending = Boolean(
    isLlmModalOpen
    && editingLlmOption?.credentialConfigured
    && editingLlmOption.id
    && form.id
    && !editingLlmOption.apiKey
    && editingLlmApiKey === null,
  );
  const llmModalDraftScope = `${form.id || id || 'new'}:${
    editingLlmOptionIndex === null
      ? 'add'
      : `edit:${editingLlmOption?.id || editingLlmOptionIndex}`
  }`;
  const isProjectSetupIncomplete = !isNew
    && !challengeShareReady;
  const isRuntimeBuilding = !isNew
    && form.imageStatus === 'BUILDING';

  const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'info',      label: 'Details',    icon: <Code2 size={15}/> },
    { id: 'testcases', label: 'Test Cases', icon: <FlaskConical size={15}/> },
    { id: 'files',     label: 'Starter Files', icon: <FileSearch size={15}/> },
    { id: 'candidates', label: 'Candidates', icon: <UserPlus size={15}/> },
    { id: 'results',    label: 'Results', icon: <CheckCircle size={15}/> },
    { id: 'ai',         label: 'AI Settings', icon: <Bot size={15}/> },
  ];
  const candidateColumns: DataTableColumn<ProjectAccess>[] = [
    {
      id: 'email',
      header: 'Email',
      accessor: candidate => candidate.userEmail,
      sortable: true,
      mobilePrimary: true,
      width: '22%',
      cell: candidate => (
        <span className="data-table-primary-text">
          <strong title={candidate.userEmail}>{candidate.userEmail}</strong>
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Candidate status',
      accessor: candidate => CANDIDATE_STATUS_LABELS[candidate.status],
      sortable: false,
      width: '13%',
      cell: candidate => (
        <span className={`ps-candidate-status ps-candidate-status--${candidate.status.toLowerCase().replace(/_/g, '-')}`}>
          {CANDIDATE_STATUS_LABELS[candidate.status]}
        </span>
      ),
    },
    {
      id: 'invitedAt',
      header: 'Invited at',
      accessor: candidate => Date.parse(candidate.invitedAt || candidate.grantedAt) || 0,
      sortable: true,
      width: '14%',
      cell: candidate => (
        <time className="ps-candidate-date" dateTime={candidate.invitedAt || candidate.grantedAt}>
          {formatCandidateDate(candidate.invitedAt || candidate.grantedAt)}
        </time>
      ),
    },
    {
      id: 'joinedAt',
      header: 'Joined at',
      accessor: candidate => candidate.joinedAt ? Date.parse(candidate.joinedAt) || 0 : 0,
      sortable: true,
      width: '14%',
      cell: candidate => candidate.joinedAt
        ? (
          <time className="ps-candidate-date" dateTime={candidate.joinedAt}>
            {formatCandidateDate(candidate.joinedAt)}
          </time>
        )
        : <span className="ps-candidate-date">—</span>,
    },
    {
      id: 'completedAt',
      header: 'Completed at',
      accessor: candidate => candidate.completedAt ? Date.parse(candidate.completedAt) || 0 : 0,
      sortable: false,
      width: '17%',
      cell: candidate => candidate.completedAt
        ? (
          <time className="ps-candidate-date" dateTime={candidate.completedAt}>
            {formatCandidateDate(candidate.completedAt)}
          </time>
        )
        : <span className="ps-candidate-date">—</span>,
    },
    {
      id: 'actions',
      header: 'Actions',
      action: true,
      align: 'end',
      searchable: false,
      width: '20%',
      cell: candidate => (
        <span className="data-table-actions ps-candidate-actions">
          {candidate.status === 'LINK_UPDATE_REQUIRED' && (
            <button
              type="button"
              onClick={() => void handleSendSecureLink(candidate.userEmail)}
              className="ps-candidate-link-upgrade"
              disabled={Boolean(resendingCandidateEmail) || inviting}
              aria-label={`Send secure interview link to ${candidate.userEmail}`}
            >
              {resendingCandidateEmail === candidate.userEmail
                ? <LoaderCircle className="ps-spin" size={14} />
                : <RefreshCw size={14} />}
              Send secure link
            </button>
          )}
          {candidate.status === 'JOINED' && isCandidateSessionLive(candidate) && (
            <button
              type="button"
              onClick={() => setActiveChatCandidate(candidate.userEmail)}
              className="data-table-action ps-candidate-action"
              title="Live chat and terminals"
              aria-label={`Open live chat and terminals for ${candidate.userEmail}`}
            >
              <MessageCircle size={18} />
            </button>
          )}
          {canViewCandidateSession(candidate) && (
            <button
              type="button"
              onClick={() => void handleViewCandidate(candidate)}
              className="data-table-action ps-candidate-action"
              disabled={Boolean(resolvingViewerEmail)}
              title="View candidate session"
              aria-label={`View candidate session for ${candidate.userEmail}`}
            >
              {resolvingViewerEmail === candidate.userEmail
                ? <LoaderCircle className="ps-spin" size={16} />
                : <Eye size={18} />}
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleRevokeAccess(candidate.userEmail)}
            className="data-table-action data-table-action--danger ps-candidate-action"
            disabled={Boolean(revokingCandidateEmail)}
            title={revokingCandidateEmail === candidate.userEmail
              ? 'Revoking access…'
              : 'Revoke access'}
            aria-label={revokingCandidateEmail === candidate.userEmail
              ? `Revoking access for ${candidate.userEmail}`
              : `Revoke access for ${candidate.userEmail}`}
            aria-busy={revokingCandidateEmail === candidate.userEmail}
          >
            {revokingCandidateEmail === candidate.userEmail
              ? <LoaderCircle className="ps-spin" size={16} />
              : <Trash2 size={18} />}
          </button>
        </span>
      ),
    },
  ];
  const resultColumns: DataTableColumn<ProjectAccess>[] = [
    {
      id: 'email',
      header: 'Candidate',
      accessor: candidate => candidate.userEmail,
      sortable: true,
      mobilePrimary: true,
      width: '40%',
      cell: candidate => (
        <span className="data-table-primary-text">
          <strong title={candidate.userEmail}>{candidate.userEmail}</strong>
        </span>
      ),
    },
    {
      id: 'testsPassed',
      header: 'Test cases passed',
      accessor: candidate => candidate.lastSubmissionPassedTests ?? -1,
      sortable: false,
      width: '30%',
      cell: candidate => candidate.lastSubmissionAt
        ? (
          <span>
            <strong>{candidate.lastSubmissionPassedTests ?? 0}</strong>
            {' / '}
            {candidate.lastSubmissionTotalTests ?? 0}
          </span>
        )
        : <span className="ps-candidate-date">Not submitted</span>,
    },
    {
      id: 'timeTaken',
      header: 'Time to last submission',
      accessor: candidate =>
        candidate.lastSubmissionElapsedSeconds ?? -1,
      sortable: false,
      width: '30%',
      cell: candidate => (
        <span className="ps-candidate-date">
          {formatSubmissionElapsed(
            candidate.lastSubmissionElapsedSeconds,
          )}
        </span>
      ),
    },
  ];

  return (
    <>
      {isRuntimeBuilding && (
        <ProjectIndexingBlocker
          projectName={form.name}
          themeColor={branding.themeColor}
        />
      )}
      <div
        className="ps-page"
        style={getTenantThemeStyle(branding.themeColor)}
        aria-hidden={isRuntimeBuilding ? true : undefined}
        inert={isRuntimeBuilding ? true : undefined}
      >
      {/* Top bar */}
      <header className="ps-topbar">
        <button
          className="ps-back-btn"
          onClick={() => void handleBackToChallenges()}
          disabled={leavingSettings}
          aria-busy={leavingSettings}
          aria-label={`Back to ${branding.companyName} challenges`}
        >
          <ArrowLeft size={16} />
          <span className="ps-tenant-brand-mark">
            {logoUrl && failedBrandLogoUrl !== logoUrl ? (
              <img
                src={logoUrl}
                alt=""
                aria-hidden="true"
                onError={() => setFailedBrandLogoUrl(logoUrl)}
              />
            ) : (
              <BrandLogo />
            )}
          </span>
          <span className="ps-tenant-brand-name">
            {branding.companyName}
          </span>
        </button>
        <div className="ps-topbar-center">
          <Code2 size={16} className="ps-topbar-icon" />
          <span className="ps-topbar-name">{isNew ? 'New Challenge' : form.name}</span>
          {form.id
            && draftSaveState !== 'idle'
            && (
              draftSaveState === 'error' ? (
                <button
                  type="button"
                  className="ps-draft-save-state ps-draft-save-state--error"
                  onClick={retryDraftSave}
                  aria-label="Retry saving this challenge draft"
                >
                  <RefreshCw size={13} />
                  <span>Retry draft save</span>
                </button>
              ) : (
                <span
                  className={`ps-draft-save-state ps-draft-save-state--${draftSaveState}`}
                  role="status"
                  aria-live="polite"
                >
                  {draftSaveState === 'saving' ? (
                    <LoaderCircle className="ps-spin" size={13} />
                  ) : (
                    <CheckCircle size={13} />
                  )}
                  <span>
                    {draftSaveState === 'saving'
                      ? 'Saving draft…'
                      : 'Draft saved'}
                  </span>
                </span>
              )
            )}
        </div>
        <div className="ps-topbar-right">
          {!isNew && (
            <RecruiterNotificationBell
              dark
              onOpenNotification={(notification) => {
                if (notification.projectId !== form.id) return false;
                setTab('candidates');
                if (notification.kind === 'chat') {
                  setViewingCandidate(null);
                  setActiveChatCandidate(notification.candidateEmail);
                }
                return true;
              }}
            />
          )}
        </div>
      </header>

      {isProjectSetupIncomplete && projectSetupStatus && (
        <section
          className={`ps-indexing-progress-bar${
            projectSetupStatus.failed
              ? ' ps-indexing-progress-bar--error'
              : ''
          }`}
          role="status"
          aria-live="polite"
          aria-label="Project setup status"
        >
          <span className="ps-indexing-progress-icon" aria-hidden="true">
            {projectSetupStatus.failed ? (
              <AlertTriangle size={19} />
            ) : projectSetupStatus.busy ? (
              <LoaderCircle className="ps-spin" size={19} />
            ) : (
              <Wrench size={19} />
            )}
          </span>
          <span className="ps-indexing-progress-copy">
            <strong>{form.name?.trim() || 'This challenge'}</strong>
            <span>{projectSetupStatus.message}</span>
          </span>
          {form.indexingStatus === 'FAILED' && form.projectArchiveKey && (
            <button
              type="button"
              className="ps-indexing-progress-action"
              onClick={() => void handleRetryIndexing()}
              disabled={retryingIndexing}
              aria-busy={retryingIndexing}
            >
              {retryingIndexing
                ? <LoaderCircle className="ps-spin" size={16} />
                : <RefreshCw size={16} />}
              {retryingIndexing ? 'Retrying…' : 'Retry indexing'}
            </button>
          )}
          <span className="ps-indexing-progress-lock">
            {projectSetupStatus.label}
          </span>
        </section>
      )}

      {/* Tabs row — tabs on left, action button on right */}
      <div className="ps-tabs" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 0 }}>
          {TABS.map(t => (
            <button key={t.id} className={`ps-tab${activeTab === t.id ? ' ps-tab--active' : ''}`}
              onClick={() => handleTabSwitch(t.id)}>
              {t.icon} {t.label}
              {t.id === 'testcases' && testCases.length > 0 && (
                <span className="ps-tab-count">{testCases.length}</span>
              )}
            </button>
          ))}
        </div>
        {(() => {
            const currentIdx = TABS.findIndex(t => t.id === activeTab);
            const isLastTab = currentIdx === TABS.length - 1;
            return (
              <div style={{ display: 'flex', gap: '8px', paddingRight: '8px' }}>
                <button
                  type="button"
                  className={isLastTab ? 'ps-drawer-save' : 'ps-step-next'}
                  onClick={async () => {
                    if (!form.name?.trim()) { toast.error('Please enter a Challenge Name first'); return; }
                    if (isLastTab) {
                      await handleFinalSave();
                    } else {
                      await handleTabSwitch(TABS[currentIdx + 1].id);
                    }
                  }}
                  disabled={saving}
                  style={{ fontSize: 13, padding: '7px 20px' }}
                >
                  {saving
                    ? 'Saving…'
                    : isLastTab
                      ? finalSaveActionLabel
                      : 'Next →'}
                </button>
                {isLastTab && (
                  <button
                    type="button"
                    className={form.status === 'ACTIVE'
                      ? 'ps-drawer-cancel ps-deactivate-btn'
                      : 'ps-drawer-save'}
                    onClick={handleToggleActivation}
                    disabled={saving || (
                      form.status !== 'ACTIVE'
                      && !hasUsableCodeIndex
                    )}
                    title={form.status !== 'ACTIVE' && !hasUsableCodeIndex
                      ? 'Available after code embeddings and indexing finish'
                      : undefined}
                    style={{ fontSize: 13, padding: '7px 20px' }}
                  >
                    {form.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                  </button>
                )}
              </div>
            );
        })()}
      </div>

      <div className={`ps-body${
        activeTab === 'candidates' || activeTab === 'results'
          ? ' ps-body--wide'
          : ''
      }`}>

        {/* ── INFO TAB ── */}
        {activeTab === 'info' && (
          <div className="ps-section">
            <div className="ad-editor-grid">
              {/* Left column */}
              <div className="ad-editor-col">
                <div className="ps-settings-card">
                  <h3 className="ps-settings-card-title" style={{ marginBottom: 16 }}>Basic Info</h3>
                  <div className="ps-field">
                    <label className="ps-label">Challenge Name <span className="ps-required">*</span></label>
                    <input className="ps-input" placeholder="Fix the Memory Leak" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="ps-field" style={{ marginTop: 14 }}>
                    <label className="ps-label">Short Description</label>
                    <textarea className="ps-input ad-textarea" rows={2} placeholder="One-line description for the challenge list" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
                  </div>
                  <div className="ps-field" style={{ marginTop: 14 }}>
                    <label className="ps-label">README (Markdown)</label>
                    <textarea className="ps-input ps-input--mono ad-textarea" rows={8} placeholder="## Challenge Title&#10;&#10;Describe the bug to fix..." value={form.readme || ''} onChange={e => setForm({ ...form, readme: e.target.value })} />
                  </div>
                  <div className="ps-field" style={{ marginTop: 14 }}>
                    <label className="ps-label">
                      Tags <span className="ps-optional">(comma or Enter to add)</span>
                    </label>
                    <div className="ps-token-field">
                      {tags.map(tag => (
                        <span className="ps-token-chip" key={tag}>
                          {tag}
                          <button
                            type="button"
                            className="ps-token-remove"
                            aria-label={`Remove ${tag} tag`}
                            onClick={() => setTags(current =>
                              current.filter(currentTag => currentTag !== tag)
                            )}
                          >
                            <X size={13} />
                          </button>
                        </span>
                      ))}
                      <input
                        className="ps-token-input"
                        aria-label="Add challenge tag"
                        placeholder={tags.length === 0
                          ? 'Node.js, Memory, Performance'
                          : 'Add another tag'}
                        value={tagInput}
                        onChange={event => {
                          const segments = event.target.value.split(',');
                          if (segments.length === 1) {
                            setTagInput(event.target.value);
                            return;
                          }
                          addTags(segments.slice(0, -1));
                          setTagInput(segments.at(-1) ?? '');
                        }}
                        onBlur={commitTagInput}
                        onKeyDown={event => {
                          if (event.key === 'Enter' || event.key === ',') {
                            event.preventDefault();
                            commitTagInput();
                          } else if (
                            event.key === 'Backspace'
                            && !tagInput
                            && tags.length > 0
                          ) {
                            setTags(current => current.slice(0, -1));
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right column */}
              <div className="ad-editor-col">
                <div className="ps-settings-card">
                  <h3 className="ps-settings-card-title" style={{ marginBottom: 16 }}>Configuration</h3>

                  <div className="ps-field-row">
                    <div className="ps-field ps-field--sm">
                      <label className="ps-label">Difficulty</label>
                      <div className="ps-select-wrap">
                        <select className="ps-select" value={form.difficulty || 'MEDIUM'} onChange={e => setForm({ ...form, difficulty: e.target.value as Project['difficulty'] })}>
                          <option>EASY</option><option>MEDIUM</option><option>HARD</option>
                        </select>
                        <ChevronDown size={13} className="ps-select-icon" />
                      </div>
                    </div>
                    <div className="ps-field ps-field--sm">
                      <label className="ps-label">Category</label>
                      <div className="ps-select-wrap">
                        <select className="ps-select" value={form.category || 'backend'} onChange={e => setForm({ ...form, category: e.target.value as Project['category'] })}>
                          <option value="backend">Backend</option>
                          <option value="frontend">Frontend</option>
                          <option value="fullstack">Fullstack</option>
                        </select>
                        <ChevronDown size={13} className="ps-select-icon" />
                      </div>
                    </div>
                  </div>

                  <div className="ps-field-row" style={{ marginTop: 14 }}>
                      <div className="ps-field ps-field--grow">
                        <label className="ps-label">Languages</label>
                        <div className="ps-select-wrap">
                          <select 
                            className="ps-select" 
                            value="" 
                            onChange={e => {
                              const val = e.target.value;
                              if (val && !form.languages?.includes(val)) {
                                setForm({ ...form, languages: [...(form.languages || []), val] });
                              }
                            }}
                          >
                            <option value="">Add a language...</option>
                            {['JavaScript','TypeScript','Python','Go','Java','Rust','C++'].map(l => (
                              <option key={l} value={l} disabled={form.languages?.includes(l)}>{l}</option>
                            ))}
                          </select>
                          <ChevronDown size={13} className="ps-select-icon" />
                        </div>
                        {form.languages && form.languages.length > 0 && (
                          <div className="ps-token-list">
                            {form.languages.map(lang => (
                              <span className="ps-token-chip" key={lang}>
                                {lang}
                                <button
                                  type="button"
                                  className="ps-token-remove"
                                  aria-label={`Remove ${lang} language`}
                                  onClick={() => setForm({ ...form, languages: form.languages?.filter(l => l !== lang) })}
                                >
                                  <X size={13} />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="ps-field ps-field--sm">
                        <label className="ps-label">Est. Minutes</label>
                        <input className="ps-input" type="number" value={form.estimatedMinutes || 45} onChange={e => setForm({ ...form, estimatedMinutes: +e.target.value })} />
                      </div>
                    </div>

                    <div className="ps-field" style={{ marginTop: 14 }}>
                      <label className="ps-label">Dockerfile Path</label>
                      <input className="ps-input ps-input--mono" placeholder="Dockerfile (or path/to/Dockerfile)" value={form.dockerFilePath || ''} onChange={e => setForm({ ...form, dockerFilePath: e.target.value })} />
                    </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TEST CASES TAB ── */}
        {activeTab === 'testcases' && (
          <div className="ps-section">
            <div className="ps-section-header">
              <div>
                <h2 className="ps-section-title">Test Cases</h2>
                <p className="ps-section-sub">Run inside Docker when a student submits. Students cannot see these.</p>
              </div>
              <button className="ps-add-btn" onClick={openNew}><Plus size={14} /> Add Test Case</button>
            </div>

            <div className="ps-info-banner">
              <div className="ps-info-row"><span className="ps-info-step"><Globe size={13}/> HTTP</span>Make HTTP request to running app, check status + body.</div>
              <div className="ps-info-row"><span className="ps-info-step"><Terminal size={13}/> Command</span>Run shell command in container, check exit code / output.</div>
              <div className="ps-info-row"><span className="ps-info-step"><FileSearch size={13}/> File Exists</span>Assert file exists at path inside container.</div>
            </div>

            {testCases.length === 0 ? (
              <div className="ps-empty">
                <FlaskConical size={36} className="ps-empty-icon" />
                <p className="ps-empty-title">No test cases yet</p>
                <p className="ps-empty-sub">Add test cases that validate the student's fix.</p>
                <button className="ps-add-btn" onClick={openNew}><Plus size={14}/> Add First Test Case</button>
              </div>
            ) : (
              <div className="ps-tc-list">
                {testCases.map((tc, i) => (
                  <div key={tc.id} className="ps-tc-card">
                    <div className="ps-tc-left">
                      <span className="ps-tc-num">{i + 1}</span>
                      <div>
                        <div className="ps-tc-name">{tc.name}</div>
                        <div className="ps-tc-meta">
                          <span className={`ps-type-badge ${TYPE_META[tc.type]?.cls}`}>{TYPE_META[tc.type]?.icon} {TYPE_META[tc.type]?.label}</span>
                          {tc.type === 'http'        && <code className="ps-tc-detail">{tc.method} {tc.endpoint}</code>}
                          {tc.type === 'command'     && <code className="ps-tc-detail">{tc.command}</code>}
                          {tc.type === 'file_exists' && <code className="ps-tc-detail">{tc.path}</code>}
                          <span className="ps-tc-timeout">{tc.timeoutSeconds}s</span>
                        </div>
                      </div>
                    </div>
                    <div className="ps-tc-actions">
                      <button className="ps-tc-btn" onClick={() => openEdit(tc)}><Edit2 size={14}/></button>
                      <button className="ps-tc-btn ps-tc-btn--danger" onClick={() => deleteTC(tc.id)}><Trash2 size={14}/></button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Drawer */}
            {showDrawer && editingTC && (
              <div className="ps-drawer-overlay" onClick={closeDrawer}>
                <div className="ps-drawer" onClick={e => e.stopPropagation()}>
                  <div className="ps-drawer-header">
                    <h3 className="ps-drawer-title">{testCases.find(t => t.id === editingTC.id) ? 'Edit' : 'New'} Test Case</h3>
                    <button className="ps-drawer-close" onClick={closeDrawer}><X size={18}/></button>
                  </div>
                  <div className="ps-drawer-body">
                    <div className="ps-field">
                      <label className="ps-label">Name <span className="ps-required">*</span></label>
                      <input className="ps-input" placeholder="GET /health returns 200" value={editingTC.name} onChange={e => setEditingTC({ ...editingTC, name: e.target.value })} />
                    </div>
                    <div className="ps-field">
                      <label className="ps-label">Type</label>
                      <div className="ps-type-select">
                        {(['http','command','file_exists'] as TestType[]).map(t => (
                          <button key={t} className={`ps-type-opt${editingTC.type === t ? ' ps-type-opt--active' : ''}`} onClick={() => setEditingTC({ ...editingTC, type: t })}>
                            {TYPE_META[t].icon} {TYPE_META[t].label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {editingTC.type === 'http' && (<>
                      <div className="ps-field-row">
                        <div className="ps-field ps-field--sm">
                          <label className="ps-label">Method</label>
                          <div className="ps-select-wrap">
                            <select className="ps-select" value={editingTC.method} onChange={e => setEditingTC({ ...editingTC, method: e.target.value })}>
                              {['GET','POST','PUT','DELETE','PATCH'].map(m => <option key={m}>{m}</option>)}
                            </select>
                            <ChevronDown size={13} className="ps-select-icon"/>
                          </div>
                        </div>
                        <div className="ps-field ps-field--grow">
                          <label className="ps-label">Endpoint URL</label>
                          <input className="ps-input" placeholder="http://localhost:3000/api/data" value={editingTC.endpoint} onChange={e => setEditingTC({ ...editingTC, endpoint: e.target.value })} />
                        </div>
                      </div>

                      <ParamBuilder label="Query Parameters" params={editingTC.queryParams || []} onChange={p => setEditingTC({ ...editingTC, queryParams: p })} />
                      <ParamBuilder label="Request Parameters" params={editingTC.requestParams || []} onChange={p => setEditingTC({ ...editingTC, requestParams: p })} />

                      {['POST','PUT','PATCH'].includes(editingTC.method || '') && (
                        <>
                          <div className="ps-field">
                            <label className="ps-label">Payload Type</label>
                            <div className="ps-select-wrap ps-field-control--fixed">
                              <select className="ps-select" value={editingTC.payloadType || 'json'} onChange={e => setEditingTC({ ...editingTC, payloadType: e.target.value as NonNullable<TC['payloadType']> })}>
                                <option value="json">JSON</option>
                                <option value="string">String</option>
                              </select>
                              <ChevronDown size={13} className="ps-select-icon"/>
                            </div>
                          </div>
                          <div className="ps-field">
                            <label className="ps-label">Payload</label>
                            <textarea className="ps-input ps-textarea ps-textarea--lg" placeholder='{"key": "value"}' value={editingTC.payload || ''} onChange={e => setEditingTC({ ...editingTC, payload: e.target.value })} />
                          </div>
                        </>
                      )}

                      <div className="ps-field-row">
                        <div className="ps-field ps-field--sm">
                          <label className="ps-label">Output Type</label>
                          <div className="ps-select-wrap">
                            <select className="ps-select" value={editingTC.expectedOutputType || 'json'} onChange={e => setEditingTC({ ...editingTC, expectedOutputType: e.target.value as NonNullable<TC['expectedOutputType']> })}>
                              <option value="json">JSON</option>
                              <option value="string">String</option>
                            </select>
                            <ChevronDown size={13} className="ps-select-icon"/>
                          </div>
                        </div>
                        <div className="ps-field ps-field--sm">
                          <label className="ps-label">Match Type</label>
                          <div className="ps-select-wrap">
                            <select className="ps-select" value={editingTC.expectedOutputMatchType || 'contains'} onChange={e => setEditingTC({ ...editingTC, expectedOutputMatchType: e.target.value as NonNullable<TC['expectedOutputMatchType']> })}>
                              <option value="contains">Contains</option>
                              <option value="exact">Exact Match</option>
                            </select>
                            <ChevronDown size={13} className="ps-select-icon"/>
                          </div>
                        </div>
                      </div>
                      <div className="ps-field">
                        <label className="ps-label">Expected Output</label>
                        <textarea className="ps-input ps-textarea" placeholder='{"success": true}' value={editingTC.expectedOutput || ''} onChange={e => setEditingTC({ ...editingTC, expectedOutput: e.target.value })} />
                      </div>
                      <div className="ps-field ps-field--sm ps-field-control--fixed">
                        <label className="ps-label">Expected Status</label>
                        <input className="ps-input" type="number" value={editingTC.expectedStatus} onChange={e => setEditingTC({ ...editingTC, expectedStatus: +e.target.value })} />
                      </div>
                    </>)}
                    {editingTC.type === 'command' && (<>
                      <div className="ps-field">
                        <label className="ps-label">Command</label>
                        <input className="ps-input ps-input--mono" placeholder="node test/memory.js" value={editingTC.command} onChange={e => setEditingTC({ ...editingTC, command: e.target.value })} />
                        <p className="ps-hint">Runs inside /workspace in Docker container</p>
                      </div>
                      <div className="ps-field-row">
                        <div className="ps-field ps-field--sm">
                          <label className="ps-label">Expected Exit Code</label>
                          <input className="ps-input" type="number" value={editingTC.expectedExitCode} onChange={e => setEditingTC({ ...editingTC, expectedExitCode: +e.target.value })} />
                        </div>
                        <div className="ps-field ps-field--grow">
                          <label className="ps-label">Output Contains <span className="ps-optional">(optional)</span></label>
                          <input className="ps-input" placeholder="PASS" value={editingTC.expectedBodyContains} onChange={e => setEditingTC({ ...editingTC, expectedBodyContains: e.target.value })} />
                        </div>
                      </div>
                    </>)}
                    {editingTC.type === 'file_exists' && (
                      <div className="ps-field">
                        <label className="ps-label">File Path</label>
                        <input className="ps-input ps-input--mono" placeholder="src/server.js" value={editingTC.path} onChange={e => setEditingTC({ ...editingTC, path: e.target.value })} />
                        <p className="ps-hint">Relative to /workspace in the container</p>
                      </div>
                    )}
                    <div className="ps-field-row">
                      <div className="ps-field ps-field--sm">
                        <label className="ps-label">Timeout (seconds)</label>
                        <input className="ps-input" type="number" value={editingTC.timeoutSeconds} onChange={e => setEditingTC({ ...editingTC, timeoutSeconds: +e.target.value })} />
                      </div>
                      <div className="ps-field ps-field--grow">
                        <label className="ps-label">Visibility</label>
                        <div className="ps-visibility-control">
                          <label>
                            <input 
                              type="checkbox" 
                              checked={editingTC.isPublic !== false} 
                              onChange={e => setEditingTC({ ...editingTC, isPublic: e.target.checked })}
                            />
                            {editingTC.isPublic !== false ? 'Public (Visible to candidates)' : 'Private (Hidden from candidates)'}
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="ps-drawer-footer">
                    <button className="ps-drawer-cancel" onClick={closeDrawer}>Cancel</button>
                    <button className="ps-drawer-save" onClick={saveTC} disabled={savingTC}>
                      {savingTC ? 'Saving…' : <><CheckCircle size={14}/> Save Test Case</>}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── FILES TAB ── */}
        {activeTab === 'files' && (
          <div className="ps-section">
            <div className="ps-section-header">
              <div>
                <h2 className="ps-section-title">Starter Files</h2>
                <p className="ps-section-sub">These files are cloned into the student's editor when they start this challenge.</p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <label className="ps-add-btn" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Plus size={14}/> Upload Folder
                  <input
                    key={directoryInputKey}
                    type="file"
                    {...DIRECTORY_INPUT_PROPS}
                    multiple
                    style={{ display: 'none' }}
                    onChange={async (e) => {
                      const fileList = e.target.files;
                      if (!fileList || fileList.length === 0) return;
                      toast.loading('Zipping files...', { id: 'upload' });
                      try {
                        const zip = new JSZip();
                        let fileCount = 0;
                        let skippedFileCount = 0;
                        for (let i = 0; i < fileList.length; i++) {
                          const file = fileList[i];
                          const relativePath = file.webkitRelativePath || file.name;
                          if (!isUploadableProjectFile(relativePath)) {
                            skippedFileCount++;
                            continue;
                          }
                          const pathParts = relativePath.split('/').filter(Boolean);
                          if (pathParts.length > 1) {
                            pathParts.shift(); // remove root folder name
                          }
                          const path = pathParts.join('/');
                          if (path) {
                            zip.file(path, file);
                            fileCount++;
                          }
                        }
                        
                        if (fileCount === 0) {
                          toast.error('No readable files found', { id: 'upload' });
                          return;
                        }

                        const zipBlob = await zip.generateAsync({ type: 'blob' });
                        if (zipBlob.size > MAX_PROJECT_ARCHIVE_BYTES) {
                          toast.error(
                            'The source archive is larger than 100 MB after generated and dependency folders were removed.',
                            { id: 'upload' },
                          );
                          return;
                        }
                        toast.loading('Uploading starter files…', { id: 'upload' });
                        
                        let targetId = form.id;
                        if (!targetId) {
                          if (!form.name?.trim()) {
                            toast.error('Please enter a Challenge Name on the Details tab and click Create first.', { id: 'upload' });
                            return;
                          }
                          const createdDraftId =
                            await createDraftIdentity();
                          if (!createdDraftId) return;
                          targetId = createdDraftId;
                        }
                        
                        const key = await recruiterService.uploadProjectFiles(targetId, zipBlob);
                        setForm(current => ({
                          ...current,
                          id: targetId,
                          projectArchiveKey: key,
                          indexingStatus: 'IN_PROGRESS',
                          indexedChunkCount: 0,
                          imageStatus: 'NONE',
                        }));
                        
                        toast.success(
                          `Uploaded ${fileCount} source files${skippedFileCount > 0 ? `; skipped ${skippedFileCount} generated or dependency files` : ''}. Code indexing started; Docker will be prepared on the final Save.`,
                          { id: 'upload' },
                        );
                        try {
                          const tree = await recruiterService.getProjectFileTree(
                            targetId,
                            { page: 0, size: 100 },
                          );
                          setFileTree(tree.items);
                          setFileTreePage(tree);
                        } catch (e) {
                          console.error('Failed to refresh tree', e);
                        }
                        // KEY FIX: If this is a new template, navigate to its real URL.
                        // This means on refresh, the browser loads /recruiter/projects/{id}
                        // which triggers useEffect to load from DB (where stub was saved).
                        if (isNew) {
                          navigate(`/recruiter/projects/${targetId}/settings`, { replace: true });
                        }
                      } catch (error) {
                        console.error('Upload failed', error);
                        toast.error(
                          getApiErrorMessage(
                            error,
                            'Failed to upload starter files.',
                          ),
                          { id: 'upload' },
                        );
                      } finally {
                        setDirectoryInputKey((current) => current + 1);
                      }
                    }}
                  />
                </label>
              </div>
            </div>
            <section className="ps-settings-card ps-environment-card">
              <div className="ps-settings-card-header">
                <div className="ps-environment-heading">
                  <span className="ps-environment-icon" aria-hidden="true">
                    <ShieldCheck size={18} />
                  </span>
                  <div>
                    <h3 className="ps-settings-card-title">Container Environment</h3>
                    <p className="ps-settings-card-sub">
                      Paste dotenv content using one <code>KEY=VALUE</code> entry per line.
                    </p>
                  </div>
                </div>
                <span
                  className={`ps-environment-status${
                    (
                      environmentDirty
                        ? environmentDraft.trim().length > 0
                        : form.environmentConfigured
                    )
                      ? ' ps-environment-status--configured'
                      : ''
                  }`}
                >
                  {environmentDirty
                    ? (
                        environmentDraft.trim().length > 0
                          ? 'Ready to save'
                          : 'Will be removed'
                      )
                    : (form.environmentConfigured ? 'Configured' : 'Not configured')}
                </span>
              </div>

              <div className="ps-environment-input-wrap">
                <textarea
                  id="project-environment"
                  className={`ps-input ps-input--mono ps-environment-textarea${
                    showEnvironmentValues ? '' : ' ps-environment-textarea--masked'
                  }`}
                  rows={8}
                  value={environmentDraft}
                  onChange={(event) => {
                    setEnvironmentDraft(event.target.value);
                    setEnvironmentDirty(true);
                  }}
                  placeholder={
                    form.environmentConfigured && !environmentDirty
                      ? 'Environment is configured. Paste new dotenv content here to replace it.'
                      : 'DATABASE_URL=mongodb://…\nAPI_TOKEN=…\nFEATURE_FLAG=true'
                  }
                  aria-label="Challenge container environment"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                />
                <button
                  type="button"
                  className="ps-environment-visibility"
                  onClick={() => setShowEnvironmentValues(current => !current)}
                  aria-label={showEnvironmentValues ? 'Hide environment values' : 'Show environment values'}
                  title={showEnvironmentValues ? 'Hide values' : 'Show values'}
                >
                  {showEnvironmentValues ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              <div className="ps-environment-footer">
                <p>
                  Values are encrypted at rest, excluded from uploaded files and image
                  layers, and injected when each candidate container starts. Candidate
                  APIs never return them.
                </p>
                <div className="ps-environment-actions">
                  {environmentDirty && (
                    <button
                      type="button"
                      className="ps-environment-secondary"
                      onClick={() => {
                        setEnvironmentDraft('');
                        setEnvironmentDirty(false);
                        setShowEnvironmentValues(false);
                      }}
                    >
                      Discard changes
                    </button>
                  )}
                  {(form.environmentConfigured || environmentDraft.trim()) && (
                    <button
                      type="button"
                      className="ps-environment-remove"
                      onClick={() => {
                        setEnvironmentDraft('');
                        setEnvironmentDirty(true);
                        setShowEnvironmentValues(false);
                      }}
                    >
                      Remove on Save
                    </button>
                  )}
                </div>
              </div>
            </section>
            <div className="ad-file-list">
              {fileTree.length > 0 && (
                <SimpleFileExplorer 
                  paths={fileTree} 
                  projectId={form.id || id || ""} 
                  totalFiles={fileTreePage.totalElements}
                  hasMore={!fileTreePage.last}
                  loadingMore={moreFilesLoading}
                  onLoadMore={() => void loadMoreProjectFiles()}
                  onChanged={() => setForm(current => ({
                    ...current,
                    indexingStatus: 'IN_PROGRESS',
                    imageStatus: 'NONE',
                  }))}
                  onDelete={async (deletedPaths) => { 
                    try {
                      for (const dp of deletedPaths) {
                        await recruiterService.deleteProjectFile(form.id || id || "", dp);
                      }
                      setFileTree(prev => prev.filter(p => !deletedPaths.includes(p)));
                      setFileTreePage(current => {
                        const totalElements = Math.max(
                          0,
                          current.totalElements - deletedPaths.length,
                        );
                        const totalPages = totalElements === 0
                          ? 0
                          : Math.ceil(totalElements / current.size);
                        return {
                          ...current,
                          totalElements,
                          totalPages,
                          last: totalPages === 0
                            || current.page >= totalPages - 1,
                        };
                      });
                      setForm(current => ({
                        ...current,
                        indexingStatus: 'IN_PROGRESS',
                        imageStatus: 'NONE',
                      }));
                      toast.success('Files deleted from the challenge and code index. Use final Save to prepare the runtime.');
                    } catch {
                      toast.error('Failed to delete the selected files.');
                    }
                  }} 
                />
              )}
              
              {fileTree.length === 0 && (
                <div className="ps-empty">
                  <FileSearch size={36} className="ps-empty-icon"/>
                  <p className="ps-empty-title">No starter files yet</p>
                  <p className="ps-empty-sub">Add a zip or folder containing the buggy code students need to fix.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 🔹 CANDIDATES TAB 🔹 */}
        {activeTab === 'candidates' && (
          <div className="ps-section">
            <div className="ps-section-header">
              <div>
                <h2 className="ps-section-title">Candidates</h2>
                <p className="ps-section-sub">Invite candidates to take this challenge. They will receive a magic link via email.</p>
              </div>
            </div>

            {isNew ? (
              <div className="ps-empty">
                <UserPlus size={36} className="ps-empty-icon"/>
                <p className="ps-empty-title">Save Challenge First</p>
                <p className="ps-empty-sub">You need to save the challenge before you can invite candidates.</p>
              </div>
            ) : (
              <>
                <form
                  className="ps-candidate-invite-form"
                  onSubmit={event => {
                    event.preventDefault();
                    void handleInviteCandidate();
                  }}
                >
                  <input
                    type="email"
                    className="ps-input"
                    aria-label="Candidate email"
                    autoComplete="email"
                    placeholder="candidate@example.com"
                    value={inviteEmail}
                    onChange={e => setInviteEmail(e.target.value)}
                    disabled={inviting || !challengeShareReady}
                  />
                  <button
                    type="submit"
                    className="ps-candidate-invite-btn"
                    disabled={inviting || !inviteEmail.trim() || !challengeShareReady}
                    title={challengeShareReady
                      ? 'Invite candidate'
                      : 'Project setup must finish before inviting candidates'}
                    aria-label={inviting ? 'Inviting candidate' : 'Invite candidate'}
                    aria-busy={inviting}
                  >
                    {inviting
                      ? <LoaderCircle className="ps-spin" size={18} />
                      : <Plus size={18} />}
                  </button>
                </form>

                {candidatesError && (
                  <div className="ps-candidate-error" role="alert">
                    <span>{candidatesError}</span>
                    <button
                      type="button"
                      onClick={() => form.id && void loadCandidates(form.id)}
                      disabled={candidatesLoading}
                    >
                      <RefreshCw size={14} />
                      Retry
                    </button>
                  </div>
                )}

                <div className="ps-candidates-list" aria-live="polite">
                  <DataTable
                    ariaLabel="Invited candidates"
                    className="data-table--candidates"
                    columns={candidateColumns}
                    data={candidates}
                    getRowId={candidate => candidate.id}
                    loading={candidatesLoading && candidates.length === 0}
                    loadingLabel="Loading candidate statuses…"
                    searchPlaceholder="Search candidates"
                    defaultSort={{ columnId: 'invitedAt', direction: 'desc' }}
                    initialPageSize={candidateTable.request.size}
                    serverPagination={candidateTable.controls.forPage(
                      candidatesPage.totalElements,
                      candidatesPage.totalPages,
                    )}
                    emptyState={{
                      icon: <UserPlus size={32} />,
                      title: 'No candidates invited yet',
                      description: 'Enter an email address above to send the first secure invitation.',
                    }}
                  />
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'results' && (
          <div className="ps-section">
            <div className="ps-section-header">
              <div>
                <h2 className="ps-section-title">Results</h2>
                <p className="ps-section-sub">
                  Latest test result for each candidate and the time from
                  starting the test to their last submission.
                </p>
              </div>
            </div>

            {isNew ? (
              <div className="ps-empty">
                <CheckCircle size={36} className="ps-empty-icon" />
                <p className="ps-empty-title">Save Challenge First</p>
                <p className="ps-empty-sub">
                  Candidate results are available after the challenge is saved.
                </p>
              </div>
            ) : (
              <>
                {candidatesError && (
                  <div className="ps-candidate-error" role="alert">
                    <span>{candidatesError}</span>
                    <button
                      type="button"
                      onClick={() =>
                        form.id && void loadCandidates(form.id)}
                      disabled={candidatesLoading}
                    >
                      <RefreshCw size={14} />
                      Retry
                    </button>
                  </div>
                )}

                <div className="ps-candidates-list" aria-live="polite">
                  <DataTable
                    ariaLabel="Candidate submission results"
                    className="data-table--candidates"
                    columns={resultColumns}
                    data={candidates}
                    getRowId={candidate => candidate.id}
                    loading={candidatesLoading && candidates.length === 0}
                    loadingLabel="Loading candidate results…"
                    searchPlaceholder="Search candidates"
                    defaultSort={{ columnId: 'email' }}
                    initialPageSize={candidateTable.request.size}
                    serverPagination={candidateTable.controls.forPage(
                      candidatesPage.totalElements,
                      candidatesPage.totalPages,
                    )}
                    emptyState={{
                      icon: <CheckCircle size={32} />,
                      title: 'No candidates yet',
                      description:
                        'Invite candidates to see their test results here.',
                    }}
                  />
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="ps-section">
            <div className="ps-section-header">
              <div>
                <h2 className="ps-section-title">AI Model Settings</h2>
                <p className="ps-section-sub">
                  Configure models, system prompts, skills, and MCP tools for this challenge&apos;s AI Chat.
                </p>
              </div>
              <button
                type="button"
                className="ps-add-btn"
                onClick={() => {
                  setEditingLlmApiKey(null);
                  setEditingLlmOptionIndex(null);
                  setIsLlmModalOpen(true);
                }}
              >
                <Plus size={14} /> Add Config
              </button>
            </div>
            <div className="ps-section-content" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {(!form.llmOptions || form.llmOptions.length === 0) ? (
                <div className="ps-empty" style={{ background: 'transparent' }}>
                  <p className="ps-empty-sub">No AI configurations added yet. Click "Add Config" to create one.</p>
                </div>
              ) : (
                <div className="ps-ai-config-grid">
                  {form.llmOptions.map((opt, idx) => (
                    <div key={opt.id || idx} style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16, background: '#fff' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Bot size={18} color="#3b82f6" />
                          <span style={{ fontWeight: 600, color: '#1f2937' }}>{opt.provider.toUpperCase()}</span>
                        </div>
                        <div className="ps-ai-config-actions">
                          <button
                            type="button"
                            className="ps-ai-config-action"
                            onClick={() => void handleEditLlmOption(idx)}
                            disabled={loadingLlmCredentialId === opt.id}
                            aria-label={`Edit ${opt.model} AI configuration`}
                            title="Edit AI configuration"
                          >
                            {loadingLlmCredentialId === opt.id
                              ? (
                                  <LoaderCircle
                                    size={16}
                                    className="animate-spin"
                                    aria-hidden="true"
                                  />
                                )
                              : <Edit2 size={16} aria-hidden="true" />}
                          </button>
                          <button
                            type="button"
                            className="ps-ai-config-action ps-ai-config-action--danger"
                            onClick={() => {
                              const newOpts = [...(form.llmOptions || [])];
                              newOpts.splice(idx, 1);
                              setForm({ ...form, llmOptions: newOpts });
                            }}
                            aria-label={`Delete ${opt.model} AI configuration`}
                            title="Delete AI configuration"
                          >
                            <Trash2 size={16} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      <div style={{ fontSize: 13, color: '#4b5563', display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div><strong>Model:</strong> {opt.model}</div>
                        <div>
                          <strong>Token allowance:</strong>{' '}
                          {(opt.inputTokenLimit || 131072).toLocaleString()} input
                          {' / '}
                          {(opt.outputTokenLimit || 16384).toLocaleString()} output
                        </div>
                        <div>
                          <strong>Mode:</strong>{' '}
                          {capabilityLabel(opt.capabilities)}
                        </div>
                        {normalizeLlmCapabilities(opt.capabilities)[0] === 'action' && (
                          <div>
                            <strong>Tools:</strong>{' '}
                            {opt.allowedTools?.join(', ') || 'None selected'}
                          </div>
                        )}
                        {opt.skillArchiveKey && <div><strong>Skills:</strong> Configured</div>}
                        {opt.temperature !== undefined && <div><strong>Temperature:</strong> {opt.temperature}</div>}
                        {opt.systemPrompt && <div style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}><strong>Prompt:</strong> {opt.systemPrompt}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <LlmConfigModal
        key={`${llmModalDraftScope}:${
          editingLlmApiKey === null ? 'credential-pending' : 'credential-ready'
        }`}
        isOpen={isLlmModalOpen && !llmCredentialPending}
        mode={editingLlmOption ? 'edit' : 'add'}
        initialConfig={llmModalInitialConfig}
        draftScope={llmModalDraftScope}
        canUploadSkills={Boolean(form.id) && !isNew}
        onClose={() => {
          setIsLlmModalOpen(false);
          setEditingLlmOptionIndex(null);
          setEditingLlmApiKey(null);
        }}
        onSave={async (config) => {
          let skillArchiveKey = config.skillArchiveKey;
          if (config.skillFile) {
            if (!form.id || isNew) {
              toast.error('Save the challenge before uploading a skills ZIP.');
              throw new Error('Challenge must be saved before uploading skills');
            }
            skillArchiveKey = await recruiterService.uploadSkillZip(
              form.id,
              config.skillFile,
            );
          }
          const existingOption = editingLlmOptionIndex === null
            ? undefined
            : form.llmOptions?.[editingLlmOptionIndex];
          const newOpt = {
            id: existingOption?.id
              || Math.random().toString(36).slice(2, 11),
            provider: config.provider,
            model: config.model,
            apiKey: config.credentials.apiKey,
            temperature: existingOption?.temperature ?? 0.7,
            capabilities: config.capabilities,
            inputTokenLimit: config.inputTokenLimit,
            outputTokenLimit: config.outputTokenLimit,
            systemPrompt: config.systemPrompt,
            mcpConfig: config.mcpConfig,
            mcpServerId: config.mcpServerId,
            allowedTools: config.allowedTools,
            skillArchiveKey,
            credentialConfigured: Boolean(
              config.credentials.apiKey?.trim()
              || existingOption?.credentialConfigured
            ),
            toolConnectionConfigured: Boolean(
              config.mcpServerId
              ||
              config.mcpConfig.trim()
              || existingOption?.toolConnectionConfigured
            ),
          };
          setForm(prev => ({
            ...prev,
            llmOptions: editingLlmOptionIndex === null
              ? [...(prev.llmOptions || []), newOpt]
              : (prev.llmOptions || []).map((option, optionIndex) =>
                  optionIndex === editingLlmOptionIndex
                    ? newOpt
                    : option),
          }));
          setIsLlmModalOpen(false);
          setEditingLlmOptionIndex(null);
          setEditingLlmApiKey(null);
          toast.success(
            `LLM configuration ${
              existingOption ? 'updated' : 'added'
            } in the challenge draft. Select ${finalSaveActionLabel} to apply the change.`,
          );
        }}
      />

      <ScreenRecordingModal 
        isOpen={!!viewingCandidate} 
        onClose={() => setViewingCandidate(null)} 
        projectId={form.id || ''} 
        candidateEmail={viewingCandidate?.email || ''}
        mode={viewingCandidate?.mode || 'live'}
        commandApprovals={commandApprovals}
        decidingSessionId={decidingCommandSessionId}
        onCommandDecision={(sessionId, approved) => {
          void handleCommandDecision(sessionId, approved);
        }}
      />

      {activeChatCandidate && (
        <RecruiterChatPanel
          projectId={form.id || ''}
          candidateEmail={activeChatCandidate}
          onClose={() => setActiveChatCandidate(null)}
          commandApprovals={commandApprovals}
          decidingSessionId={decidingCommandSessionId}
          onCommandDecision={(sessionId, approved) => {
            void handleCommandDecision(sessionId, approved);
          }}
        />
      )}

      </div>
    </>
  );
}
