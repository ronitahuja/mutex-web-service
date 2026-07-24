import React, { useEffect, useState, useCallback } from 'react';
import JSZip from 'jszip';
import { useNavigate, useParams } from 'react-router-dom';
import { recruiterService } from '../../services/recruiterService';
import { ScreenRecordingModal } from '../../components/ScreenRecordingModal';
import type { Project } from '../../types';
import { LlmConfigModal } from '../../components/LlmConfigModal';

import {
  ArrowLeft, Plus, Trash2, Edit2, X,
  CheckCircle, Globe, Terminal, FileSearch, ChevronDown, Code2, FlaskConical,
  File, Folder, FolderOpen, ChevronRight, Download, UserPlus, Eye, Film, PlayCircle, Bot, MessageCircle,
  BookOpenCheck, Wrench
} from 'lucide-react';
import toast from 'react-hot-toast';
import RecruiterChatPanel from './RecruiterChatPanel';
import { useAuthStore } from '../../store/authStore';
import {
  EMPTY_RECRUITER_RESOURCE_LIBRARY,
  useRecruiterResourcesStore,
  type RecruiterResource,
  type RecruiterResourceType,
} from '../../store/recruiterResourcesStore';


/* ── File Explorer ── */
interface FileTreeNode {
  name: string; path: string; isDirectory: boolean; children: FileTreeNode[];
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


const SimpleFileExplorer: React.FC<{
  paths: string[];
  projectId: string;
  onDelete: (deletedPaths: string[]) => void;
}> = ({ paths, projectId, onDelete }) => {
  const tree = React.useMemo(() => buildTree(paths), [paths]);
  const [rootExpanded, setRootExpanded] = useState(true);

  // File viewer state
  const [openFile, setOpenFile] = useState<{ path: string; name: string; content: string; loading: boolean } | null>(null);
  const [editedContent, setEditedContent] = useState('');
  const [editedFiles, setEditedFiles] = useState<Record<string, string>>({});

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
      toast.success('File updated and synced to candidates!');
    } catch (error) {
      toast.error('Failed to sync file update.');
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
            <span className="admin-vsc-badge">{paths.length} files</span>
          </button>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button className="admin-vsc-del admin-vsc-dl-btn" title="Download all files as zip" onClick={handleDownload}>
              <Download size={12} /> Download
            </button>
            <button
              className="admin-vsc-del admin-vsc-del--danger"
              title="Delete all uploaded files"
              onClick={() => { if (confirm('Delete all uploaded files?')) onDelete(paths); }}
            ><Trash2 size={12} /> Delete All</button>
          </div>
        </div>
        {rootExpanded && <div>{tree.children.map((child) =>
          <TreeNode key={child.path} node={child} depth={1} allPaths={paths} onDelete={onDelete} onOpen={handleOpen} />
        )}</div>}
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
type Tab = 'info' | 'testcases' | 'files' | 'candidates' | 'recordings' | 'resources' | 'ai';

const emptyTemplate = (): Partial<Project> => ({
  name: '', description: '', readme: '',
  difficulty: 'MEDIUM', category: 'backend', languages: [],
  tags: [], dockerFilePath: 'Dockerfile',
  estimatedMinutes: 45,
  testCases: {},
});


const ParamBuilder = ({ label, params, onChange }: { label: string, params: {key: string, value: string}[], onChange: (p: any[]) => void }) => {
  return (
    <div className="ps-field" style={{ marginBottom: 16 }}>
      <label className="ps-label">{label}</label>
      {params.map((p, i) => (
        <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
          <input className="ps-input" placeholder="Key" value={p.key} onChange={e => { const newP = [...params]; newP[i].key = e.target.value; onChange(newP); }} />
          <input className="ps-input" placeholder="Value" value={p.value} onChange={e => { const newP = [...params]; newP[i].value = e.target.value; onChange(newP); }} />
          <button className="ps-tc-btn ps-tc-btn--danger" onClick={() => { const newP = params.filter((_, idx) => idx !== i); onChange(newP); }} style={{ height: 38, width: 38, padding: 0, flexShrink: 0 }}><Trash2 size={14}/></button>
        </div>
      ))}
      <button className="ps-add-btn" onClick={() => onChange([...params, { key: '', value: '' }])} style={{ width: 'fit-content' }}><Plus size={14}/> Add {label}</button>
    </div>
  );
};

interface ProjectResourceGroupProps {
  type: RecruiterResourceType;
  resources: RecruiterResource[];
  selectedIds: string[];
  disabled: boolean;
  onToggle: (resourceId: string) => void;
  onManage: () => void;
}

function ProjectResourceGroup({
  type,
  resources,
  selectedIds,
  disabled,
  onToggle,
  onManage,
}: ProjectResourceGroupProps) {
  const isSkill = type === 'skill';
  const title = isSkill ? 'Skills' : 'MCP Tools';
  const ResourceIcon = isSkill ? BookOpenCheck : Wrench;

  return (
    <section className="ps-resource-group">
      <div className="ps-resource-group-head">
        <span className="ps-resource-group-icon"><ResourceIcon size={19} /></span>
        <div>
          <h3>{title}</h3>
          <p>Select from your recruiter-wide library.</p>
        </div>
        <span className="ps-resource-selected-count">{selectedIds.length} selected</span>
      </div>

      {resources.length > 0 ? (
        <div className="ps-resource-options">
          {resources.map((resource) => {
            const selected = selectedIds.includes(resource.id);
            return (
              <label
                className={`ps-resource-option${selected ? ' ps-resource-option--selected' : ''}`}
                key={resource.id}
              >
                <input
                  type="checkbox"
                  checked={selected}
                  disabled={disabled}
                  onChange={() => onToggle(resource.id)}
                />
                <span className="ps-resource-checkbox"><CheckCircle size={15} /></span>
                <span className="ps-resource-copy">
                  <strong>{resource.name}</strong>
                  <small>{resource.description}</small>
                </span>
              </label>
            );
          })}
        </div>
      ) : (
        <div className="ps-resource-empty">
          <ResourceIcon size={24} />
          <strong>No {title.toLowerCase()} in your library</strong>
          <p>Add a reusable entry from the recruiter sidebar first.</p>
        </div>
      )}

      <button type="button" className="ps-resource-manage" onClick={onManage}>
        Manage {title} <ChevronRight size={14} />
      </button>
    </section>
  );
}

export default function ProjectSettings() {
  const { id }   = useParams<{ id: string }>();
  const isNew    = id === 'new';
  const navigate = useNavigate();
  const recruiterId = useAuthStore((state) => state.user?.role === 'RECRUITER' ? state.user.id : '');
  const resourceLibrary = useRecruiterResourcesStore(
    (state) => state.libraries[recruiterId] ?? EMPTY_RECRUITER_RESOURCE_LIBRARY,
  );
  const toggleProjectResource = useRecruiterResourcesStore((state) => state.toggleProjectResource);

  const [form, setForm]         = useState<Partial<Project>>(emptyTemplate());
  const [activeTab, setTab]     = useState<Tab>('info');
  const [saving, setSaving]     = useState(false);
  const [loading, setLoading]   = useState(!isNew);
  const [inviteEmail, setInviteEmail] = useState('');
  const [pendingEmails, setPendingEmails] = useState<string[]>([]);
  const [inviting, setInviting] = useState(false);
  const [viewingCandidate, setViewingCandidate] = useState<string | null>(null);

  // Test case drawer
  const [testCases, setTestCases]   = useState<TC[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [recordingCandidates, setRecordingCandidates] = useState<string[]>([]);
  const [selectedRecCandidate, setSelectedRecCandidate] = useState<string | null>(null);
  const [candidateRecordings, setCandidateRecordings] = useState<any[]>([]);
  const [isLlmModalOpen, setIsLlmModalOpen] = useState(false);
  const [selectedVideoUrl, setSelectedVideoUrl] = useState<string | null>(null);
  const [loadingRecordings, setLoadingRecordings] = useState(false);
  const [activeChatCandidate, setActiveChatCandidate] = useState<string | null>(null);
  const [editingTC, setEditingTC]   = useState<TC | null>(null);
  const [showDrawer, setShowDrawer] = useState(false);
  const [savingTC, setSavingTC]     = useState(false);

  const [tagsStr, setTagsStr] = useState('');
  const [fileTree, setFileTree] = useState<string[]>([]);

  useEffect(() => {
    if (!isNew && id) {
      Promise.all([
        recruiterService.getProject(id),
        recruiterService.getProjectFileTree(id).catch(() => []),
        recruiterService.getCandidates(id).catch(() => [])
      ]).then(([t, tree, cands]) => {
        setForm({ ...emptyTemplate(), ...t });
        setTagsStr((t.tags || []).join(', '));
        setTestCases(Object.values(t.testCases || {}) as TC[]);
        setFileTree(tree || []);
        // Only show active candidates
        setCandidates((cands || []).filter((c: any) => c.active !== false));
        setLoading(false);
      }).catch(() => { toast.error('Challenge not found'); navigate('/recruiter'); });
    } else {
      setLoading(false);
    }
  }, [id, isNew]);

  useEffect(() => {
    if (!id || isNew) return;
    const evtSource = new EventSource(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'}/api/terminal/notifications/${id}`);
    evtSource.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.type === 'COMMAND_APPROVAL') {
          toast(`Candidate wants to run: ${data.command}`, { icon: '⚠️' });
        }
      } catch (err) {}
    };
    return () => evtSource.close();
  }, [id, isNew]);

  useEffect(() => {
    if (activeTab === 'recordings' && id && !isNew) {
      recruiterService.getCandidatesWithRecordings(id)
        .then(setRecordingCandidates)
        .catch(console.error);
    }
  }, [activeTab, id, isNew]);

  const handleSelectRecCandidate = async (email: string) => {
    setSelectedRecCandidate(email);
    setSelectedVideoUrl(null);
    if (!id) return;
    setLoadingRecordings(true);
    try {
      const records = await recruiterService.getCandidateRecordings(id, email);
      setCandidateRecordings(records || []);
    } catch (err) {
      toast.error('Failed to load candidate recordings');
    } finally {
      setLoadingRecordings(false);
    }
  };

  const handlePlayVideo = async (recordingS3Key: string) => {
    try {
      const url = await recruiterService.getViewUrl(recordingS3Key);
      const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
      const fullUrl = url.startsWith('http') ? url : `${API_BASE}${url}`;
      setSelectedVideoUrl(fullUrl);
    } catch (err) {
      toast.error('Failed to load video URL');
    }
  };

  /* ── auto-draft: save project when leaving Details tab if isNew ── */
  const handleTabSwitch = async (newTab: Tab) => {
    // If switching away from Details on a brand-new project, auto-create a DRAFT
    if (isNew && activeTab === 'info' && newTab !== 'info' && form.name?.trim() && !form.id) {
      try {
        const payload = {
          ...form,
          tags: tagsStr.split(',').map(s => s.trim()).filter(Boolean),
          testCases: Object.fromEntries(testCases.map(t => [t.id, t])),
          status: 'DRAFT' as const,
        };
        const created = await recruiterService.createProject(payload);
        setForm(created);
        navigate(`/recruiter/projects/${created.id}/settings`, { replace: true });
      } catch (err: any) {
        toast.error('Please fill in Challenge Name first');
        return;
      }
    }
    setTab(newTab);
  };

  /* ── save / update draft ── */
  const handleSave = async (silent = false) => {
    if (!form.name?.trim()) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        tags: tagsStr.split(',').map(s => s.trim()).filter(Boolean),
        testCases: Object.fromEntries(testCases.map(t => [t.id, t])),
      };
      const currentId = form.id || id;
      const updated = currentId && currentId !== 'new'
        ? await recruiterService.updateProject(currentId, payload)
        : await recruiterService.createProject({ ...payload, status: 'DRAFT' as const });
      setForm(updated);
      if (!silent) toast.success('Draft saved');
      if (!currentId || currentId === 'new') {
        navigate(`/recruiter/projects/${updated.id}/settings`, { replace: true });
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  
  
  /* ── toggle activation: make the challenge live or draft ── */
  const handleToggleActivation = async () => {
    const isActivating = form.status !== 'ACTIVE';
    
    if (isActivating) {
      // Validate all mandatory fields
      if (!form.name?.trim() || !form.description?.trim() || !form.readme?.trim() ||
          !form.difficulty || !form.category || !form.estimatedMinutes ||
          !tagsStr.trim() || fileTree.length === 0 || testCases.length === 0) {
        toast.error('Please fill all mandatory fields (including Starter Files & Test Cases) to activate the challenge', { duration: 4000 });
        return;
      }
    }
    
    setSaving(true);
    try {
      const payload = {
        ...form,
        tags: tagsStr.split(',').map(s => s.trim()).filter(Boolean),
        testCases: Object.fromEntries(testCases.map(t => [t.id, t])),
        status: (isActivating ? 'ACTIVE' : 'DRAFT') as 'ACTIVE' | 'DRAFT',
      };
      const currentId = form.id || (id !== 'new' ? id : undefined);
      const updated = currentId
        ? await recruiterService.updateProject(currentId, payload)
        : await recruiterService.createProject(payload);
      setForm(updated);
      toast.success(isActivating ? 'Challenge activated! Candidates with a link can now access it.' : 'Challenge deactivated. It is now a draft.');
      if (!currentId) {
        navigate(`/recruiter/projects/${updated.id}/settings`, { replace: true });
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update activation status');
    } finally {
      setSaving(false);
    }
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
    if (!form.id) return;
    try {
      await recruiterService.revokeAccess(form.id, email);
      // Remove immediately from UI — don't wait for re-fetch
      setCandidates(prev => prev.filter(c => c.userEmail !== email));
      toast.success('Access revoked');
    } catch {
      toast.error('Failed to revoke access');
    }
  };

  const addToPending = () => {
    const email = inviteEmail.trim().toLowerCase();
    if (!email) return;
    // Basic email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Please enter a valid email address');
      return;
    }
    if (pendingEmails.includes(email)) {
      toast.error('Email already added');
      return;
    }
    setPendingEmails(prev => [...prev, email]);
    setInviteEmail('');
  };

  const handleInviteAll = async () => {
    if (pendingEmails.length === 0) return;
    if (!form.id) {
      toast.error('Please save the challenge before inviting candidates.', { id: 'invite' });
      return;
    }
    setInviting(true);
    try {
      await recruiterService.inviteCandidates(form.id, pendingEmails);
      toast.success(`${pendingEmails.length} candidate${pendingEmails.length > 1 ? 's' : ''} invited successfully`);
      setPendingEmails([]);
      setInviteEmail('');
      const updatedCandidates = await recruiterService.getCandidates(form.id);
      setCandidates((updatedCandidates || []).filter((c: any) => c.active !== false));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to invite candidates');
    } finally {
      setInviting(false);
    }
  };

  if (loading) return <div className="ps-loading">Loading…</div>;

  const resourceProjectId = form.id || (!isNew ? id : undefined);
  const resourceAssignment = resourceProjectId
    ? resourceLibrary.assignments[resourceProjectId] ?? { skillIds: [], mcpToolIds: [] }
    : { skillIds: [], mcpToolIds: [] };
  const selectedSkillIds = resourceAssignment.skillIds.filter((resourceId) =>
    resourceLibrary.skills.some((resource) => resource.id === resourceId));
  const selectedMcpToolIds = resourceAssignment.mcpToolIds.filter((resourceId) =>
    resourceLibrary.mcpTools.some((resource) => resource.id === resourceId));
  const selectedResourceCount = selectedSkillIds.length + selectedMcpToolIds.length;

  const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'info',      label: 'Details',    icon: <Code2 size={15}/> },
    { id: 'testcases', label: 'Test Cases', icon: <FlaskConical size={15}/> },
    { id: 'files',     label: 'Starter Files', icon: <FileSearch size={15}/> },
    { id: 'candidates', label: 'Candidates', icon: <UserPlus size={15}/> },
    { id: 'recordings', label: 'Recordings', icon: <Film size={15}/> },
    { id: 'resources', label: 'Skills & MCP', icon: <BookOpenCheck size={15}/> },
    { id: 'ai',         label: 'AI Settings', icon: <Bot size={15}/> },
  ];

  return (
    <div className="ps-page">
      {/* Top bar */}
      <header className="ps-topbar">
        <button className="ps-back-btn" onClick={() => navigate('/recruiter')}>
          <ArrowLeft size={16} /> My Challenges
        </button>
        <div className="ps-topbar-center">
          <Code2 size={16} className="ps-topbar-icon" />
          <span className="ps-topbar-name">{isNew ? 'New Challenge' : form.name}</span>
        </div>
        <div className="ps-topbar-right" style={{ display: 'flex', justifyContent: 'flex-end' }}>
        </div>
      </header>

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
              {t.id === 'resources' && selectedResourceCount > 0 && (
                <span className="ps-tab-count">{selectedResourceCount}</span>
              )}
            </button>
          ))}
        </div>
        {(() => {
            const currentIdx = TABS.findIndex(t => t.id === activeTab);
            const isLastTab = currentIdx === TABS.length - 1;
            const disablePublish = form.indexingStatus && form.indexingStatus !== 'COMPLETED' && form.indexingStatus !== 'NONE';
            return (
              <div style={{ display: 'flex', gap: '8px', paddingRight: '8px' }}>
                <button
                  className="ps-drawer-cancel"
                  onClick={async () => {
                    if (!form.name?.trim()) { toast.error('Please enter a Challenge Name first'); return; }
                    await handleSave(true);
                    if (!isLastTab) setTab(TABS[currentIdx + 1].id);
                  }}
                  disabled={saving}
                  style={{ fontSize: 13, padding: '7px 20px' }}
                >
                  {saving ? 'Saving…' : (isLastTab ? 'Save Draft' : 'Next →')}
                </button>
                <button
                  className="ps-drawer-save"
                  onClick={handleToggleActivation}
                  disabled={saving || disablePublish}
                  style={{ fontSize: 13, padding: '7px 20px', opacity: disablePublish ? 0.6 : 1 }}
                  title={disablePublish ? 'Please wait for codebase indexing to finish' : ''}
                >
                  {form.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            );
        })()}
      </div>

      <div className="ps-body">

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
                    <input className="ps-input" placeholder="Fix the Memory Leak" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value as any })} />
                  </div>
                  <div className="ps-field" style={{ marginTop: 14 }}>
                    <label className="ps-label">Short Description</label>
                    <textarea className="ps-input ad-textarea" rows={2} placeholder="One-line description for the challenge list" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value as any })} />
                  </div>
                  <div className="ps-field" style={{ marginTop: 14 }}>
                    <label className="ps-label">README (Markdown)</label>
                    <textarea className="ps-input ps-input--mono ad-textarea" rows={8} placeholder="## Challenge Title&#10;&#10;Describe the bug to fix..." value={form.readme || ''} onChange={e => setForm({ ...form, readme: e.target.value as any })} />
                  </div>
                  <div className="ps-field" style={{ marginTop: 14 }}>
                    <label className="ps-label">Tags <span className="ps-optional">(comma separated)</span></label>
                    <input className="ps-input" placeholder="Node.js, Memory, Performance" value={tagsStr} onChange={e => setTagsStr(e.target.value)} />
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
                        <select className="ps-select" value={form.difficulty || 'MEDIUM'} onChange={e => setForm({ ...form, difficulty: e.target.value as any })}>
                          <option>EASY</option><option>MEDIUM</option><option>HARD</option>
                        </select>
                        <ChevronDown size={13} className="ps-select-icon" />
                      </div>
                    </div>
                    <div className="ps-field ps-field--sm">
                      <label className="ps-label">Category</label>
                      <div className="ps-select-wrap">
                        <select className="ps-select" value={form.category || 'backend'} onChange={e => setForm({ ...form, category: e.target.value as any })}>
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
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                            {form.languages.map(lang => (
                              <span key={lang} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 8px', background: '#e0f2fe', color: '#0284c7', borderRadius: 16, fontSize: 12, fontWeight: 600 }}>
                                {lang}
                                <X 
                                  size={14} 
                                  style={{ cursor: 'pointer' }} 
                                  onClick={() => setForm({ ...form, languages: form.languages?.filter(l => l !== lang) })}
                                />
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="ps-field ps-field--sm">
                        <label className="ps-label">Est. Minutes</label>
                        <input className="ps-input" type="number" value={form.estimatedMinutes || 45} onChange={e => setForm({ ...form, estimatedMinutes: +e.target.value as any })} />
                      </div>
                    </div>

                    <div className="ps-field" style={{ marginTop: 14 }}>
                      <label className="ps-label">Dockerfile Path</label>
                      <input className="ps-input ps-input--mono" placeholder="Dockerfile (or path/to/Dockerfile)" value={form.dockerFilePath || ''} onChange={e => setForm({ ...form, dockerFilePath: e.target.value as any })} />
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
                      <input className="ps-input" placeholder="GET /health returns 200" value={editingTC.name} onChange={e => setEditingTC({ ...editingTC, name: e.target.value as any })} />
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
                            <select className="ps-select" value={editingTC.method} onChange={e => setEditingTC({ ...editingTC, method: e.target.value as any })}>
                              {['GET','POST','PUT','DELETE','PATCH'].map(m => <option key={m}>{m}</option>)}
                            </select>
                            <ChevronDown size={13} className="ps-select-icon"/>
                          </div>
                        </div>
                        <div className="ps-field ps-field--grow">
                          <label className="ps-label">Endpoint URL</label>
                          <input className="ps-input" placeholder="http://localhost:3000/api/data" value={editingTC.endpoint} onChange={e => setEditingTC({ ...editingTC, endpoint: e.target.value as any })} />
                        </div>
                      </div>

                      <ParamBuilder label="Query Parameters" params={editingTC.queryParams || []} onChange={p => setEditingTC({ ...editingTC, queryParams: p })} />
                      <ParamBuilder label="Request Parameters" params={editingTC.requestParams || []} onChange={p => setEditingTC({ ...editingTC, requestParams: p })} />

                      {['POST','PUT','PATCH'].includes(editingTC.method || '') && (
                        <>
                          <div className="ps-field">
                            <label className="ps-label">Payload Type</label>
                            <div className="ps-select-wrap" style={{ width: '150px' }}>
                              <select className="ps-select" value={editingTC.payloadType || 'json'} onChange={e => setEditingTC({ ...editingTC, payloadType: e.target.value as any })}>
                                <option value="json">JSON</option>
                                <option value="string">String</option>
                              </select>
                              <ChevronDown size={13} className="ps-select-icon"/>
                            </div>
                          </div>
                          <div className="ps-field">
                            <label className="ps-label">Payload</label>
                            <textarea className="ps-input" style={{ minHeight: '100px', resize: 'vertical' }} placeholder='{"key": "value"}' value={editingTC.payload || ''} onChange={e => setEditingTC({ ...editingTC, payload: e.target.value })} />
                          </div>
                        </>
                      )}

                      <div className="ps-field-row">
                        <div className="ps-field ps-field--sm">
                          <label className="ps-label">Output Type</label>
                          <div className="ps-select-wrap">
                            <select className="ps-select" value={editingTC.expectedOutputType || 'json'} onChange={e => setEditingTC({ ...editingTC, expectedOutputType: e.target.value as any })}>
                              <option value="json">JSON</option>
                              <option value="string">String</option>
                            </select>
                            <ChevronDown size={13} className="ps-select-icon"/>
                          </div>
                        </div>
                        <div className="ps-field ps-field--sm">
                          <label className="ps-label">Match Type</label>
                          <div className="ps-select-wrap">
                            <select className="ps-select" value={editingTC.expectedOutputMatchType || 'contains'} onChange={e => setEditingTC({ ...editingTC, expectedOutputMatchType: e.target.value as any })}>
                              <option value="contains">Contains</option>
                              <option value="exact">Exact Match</option>
                            </select>
                            <ChevronDown size={13} className="ps-select-icon"/>
                          </div>
                        </div>
                      </div>
                      <div className="ps-field">
                        <label className="ps-label">Expected Output</label>
                        <textarea className="ps-input" style={{ minHeight: '80px', resize: 'vertical' }} placeholder='{"success": true}' value={editingTC.expectedOutput || ''} onChange={e => setEditingTC({ ...editingTC, expectedOutput: e.target.value })} />
                      </div>
                      <div className="ps-field ps-field--sm" style={{ width: '150px' }}>
                        <label className="ps-label">Expected Status</label>
                        <input className="ps-input" type="number" value={editingTC.expectedStatus} onChange={e => setEditingTC({ ...editingTC, expectedStatus: +e.target.value as any })} />
                      </div>
                    </>)}
                    {editingTC.type === 'command' && (<>
                      <div className="ps-field">
                        <label className="ps-label">Command</label>
                        <input className="ps-input ps-input--mono" placeholder="node test/memory.js" value={editingTC.command} onChange={e => setEditingTC({ ...editingTC, command: e.target.value as any })} />
                        <p className="ps-hint">Runs inside /workspace in Docker container</p>
                      </div>
                      <div className="ps-field-row">
                        <div className="ps-field ps-field--sm">
                          <label className="ps-label">Expected Exit Code</label>
                          <input className="ps-input" type="number" value={editingTC.expectedExitCode} onChange={e => setEditingTC({ ...editingTC, expectedExitCode: +e.target.value as any })} />
                        </div>
                        <div className="ps-field ps-field--grow">
                          <label className="ps-label">Output Contains <span className="ps-optional">(optional)</span></label>
                          <input className="ps-input" placeholder="PASS" value={editingTC.expectedBodyContains} onChange={e => setEditingTC({ ...editingTC, expectedBodyContains: e.target.value as any })} />
                        </div>
                      </div>
                    </>)}
                    {editingTC.type === 'file_exists' && (
                      <div className="ps-field">
                        <label className="ps-label">File Path</label>
                        <input className="ps-input ps-input--mono" placeholder="src/server.js" value={editingTC.path} onChange={e => setEditingTC({ ...editingTC, path: e.target.value as any })} />
                        <p className="ps-hint">Relative to /workspace in the container</p>
                      </div>
                    )}
                    <div className="ps-field-row">
                      <div className="ps-field ps-field--sm">
                        <label className="ps-label">Timeout (seconds)</label>
                        <input className="ps-input" type="number" value={editingTC.timeoutSeconds} onChange={e => setEditingTC({ ...editingTC, timeoutSeconds: +e.target.value as any })} />
                      </div>
                      <div className="ps-field ps-field--grow">
                        <label className="ps-label">Visibility</label>
                        <div style={{ display: 'flex', alignItems: 'center', height: '38px' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px', color: '#fff' }}>
                            <input 
                              type="checkbox" 
                              checked={editingTC.isPublic !== false} 
                              onChange={e => setEditingTC({ ...editingTC, isPublic: e.target.checked })} 
                              style={{ width: '16px', height: '16px', accentColor: '#7ec8e3', cursor: 'pointer' }}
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
                    type="file"
                    {...{ webkitdirectory: "true", directory: "true" } as any}
                    multiple
                    style={{ display: 'none' }}
                    onChange={async (e) => {
                      const fileList = e.target.files;
                      if (!fileList || fileList.length === 0) return;
                      toast.loading('Zipping files...', { id: 'upload' });
                      try {
                        const zip = new JSZip();
                        let fileCount = 0;
                        for (let i = 0; i < fileList.length; i++) {
                          const file = fileList[i];
                          if (file.webkitRelativePath.includes('node_modules') || file.webkitRelativePath.includes('.git/')) continue;
                          const pathParts = file.webkitRelativePath.split('/');
                          pathParts.shift(); // remove root folder name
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
                        toast.loading('Uploading to S3...', { id: 'upload' });
                        
                        let targetId = form.id;
                        if (!targetId) {
                          if (!form.name?.trim()) {
                            toast.error('Please enter a Challenge Name on the Details tab and click Create first.', { id: 'upload' });
                            return;
                          }
                          // Auto-save the project to create it in the database
                          const payload = {
                            ...form,
                            tags: tagsStr.split(',').map(s => s.trim()).filter(Boolean),
                            testCases: Object.fromEntries(testCases.map(t => [t.id, t])),
                          };
                          const updated = await recruiterService.createProject(payload);
                          setForm(updated);
                          targetId = updated.id;
                        }
                        
                        await recruiterService.uploadProjectFiles(targetId, zipBlob);
                        
                        toast.success(`Uploaded ${fileCount} files successfully`, { id: 'upload' });
                        try {
                          const tree = await recruiterService.getProjectFileTree(targetId);
                          setFileTree(tree || []);
                        } catch (e) {
                          console.error('Failed to refresh tree', e);
                        }
                        // KEY FIX: If this is a new template, navigate to its real URL.
                        // This means on refresh, the browser loads /recruiter/projects/{id}
                        // which triggers useEffect to load from DB (where stub was saved).
                        if (isNew) {
                          navigate(`/recruiter/projects/${targetId}/settings`, { replace: true });
                        }
                      } catch (err) {
                        console.error('Upload failed', err);
                        toast.error('Failed to upload folder', { id: 'upload' });
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
            <div className="ad-file-list">
              {fileTree.length > 0 && (
                <SimpleFileExplorer 
                  paths={fileTree} 
                  projectId={form.id || id || ""} 
                  onDelete={async (deletedPaths) => { 
                    try {
                      for (const dp of deletedPaths) {
                        await recruiterService.deleteProjectFile(form.id || id || "", dp);
                      }
                      setFileTree(prev => prev.filter(p => !deletedPaths.includes(p))); 
                      toast.success('Files deleted and synced!');
                    } catch (e) {
                      toast.error('Failed to sync file delete.');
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
                <p className="ps-empty-title">Save Project First</p>
                <p className="ps-empty-sub">You need to save the project before you can invite candidates.</p>
              </div>
            ) : (
              <>
                {/* ── Email input + stage button ── */}
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  <input
                    className="ps-input"
                    style={{ flex: 1 }}
                    placeholder="candidate@example.com"
                    value={inviteEmail}
                    onChange={e => setInviteEmail(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addToPending(); } }}
                    disabled={inviting}
                  />
                  <button
                    onClick={addToPending}
                    disabled={inviting || !inviteEmail.trim()}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      width: 40, height: 40, borderRadius: 8,
                      border: '1.5px solid #e5e7eb',
                      background: '#fff', cursor: 'pointer',
                      color: '#374151', flexShrink: 0,
                      opacity: !inviteEmail.trim() ? 0.4 : 1,
                      transition: 'all 0.15s',
                    }}
                    title="Add email to invite list"
                  >
                    <Plus size={18} />
                  </button>
                </div>

                {/* ── Staged emails list + Invite All ── */}
                {pendingEmails.length > 0 && (
                  <div style={{
                    background: '#f9fafb', border: '1px solid #e5e7eb',
                    borderRadius: 10, marginBottom: 16, overflow: 'hidden',
                  }}>
                    <div style={{
                      padding: '10px 14px 8px',
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      borderBottom: '1px solid #e5e7eb',
                    }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>
                        {pendingEmails.length} email{pendingEmails.length > 1 ? 's' : ''} queued
                      </span>
                      <button
                        onClick={handleInviteAll}
                        disabled={inviting}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 6,
                          padding: '7px 18px', borderRadius: 7, border: 'none',
                          background: '#f97316', color: '#fff',
                          fontSize: 13, fontWeight: 700, cursor: 'pointer',
                          opacity: inviting ? 0.7 : 1, transition: 'opacity 0.15s',
                        }}
                      >
                        <UserPlus size={15} />
                        {inviting ? 'Inviting...' : 'Invite All'}
                      </button>
                    </div>
                    {pendingEmails.map((email, idx) => (
                      <div
                        key={email}
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          padding: '9px 14px',
                          borderBottom: idx < pendingEmails.length - 1 ? '1px solid #f3f4f6' : 'none',
                          background: '#fff',
                        }}
                      >
                        <span style={{ fontSize: 13, color: '#374151' }}>{email}</span>
                        <button
                          onClick={() => setPendingEmails(prev => prev.filter(e => e !== email))}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', display: 'flex', padding: 4 }}
                          title="Remove"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="ps-candidates-list">
                  {candidates.filter(c => c.active !== false).length === 0 ? (
                    <div className="ps-empty" style={{ background: 'transparent' }}>
                      <p className="ps-empty-sub">No candidates invited yet.</p>
                    </div>
                  ) : (
                    <table className="ps-table" style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                          <th style={{ padding: '12px 8px', color: '#6b7280', fontWeight: 500 }}>Email</th>
                          <th style={{ padding: '12px 8px', color: '#6b7280', fontWeight: 500 }}>Status</th>
                          <th style={{ padding: '12px 8px', color: '#6b7280', fontWeight: 500 }}>Invited At</th>
                          <th style={{ padding: '12px 8px', color: '#6b7280', fontWeight: 500 }}>Started At</th>
                        </tr>
                      </thead>
                      <tbody>
                        {candidates.filter(c => c.active !== false).map(c => (
                          <tr key={c.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                            <td style={{ padding: '12px 8px' }}>{c.userEmail}</td>
                            <td style={{ padding: '12px 8px' }}>
                              {c.startedAt ? (
                                <span style={{ color: '#059669', fontSize: '12px', fontWeight: 600, background: '#d1fae5', padding: '2px 8px', borderRadius: '12px' }}>Started</span>
                              ) : c.otpVerified ? (
                                <span style={{ color: '#d97706', fontSize: '12px', fontWeight: 600, background: '#fef3c7', padding: '2px 8px', borderRadius: '12px' }}>Verified</span>
                              ) : (
                                <span style={{ color: '#4b5563', fontSize: '12px', fontWeight: 600, background: '#e5e7eb', padding: '2px 8px', borderRadius: '12px' }}>Invited</span>
                              )}
                            </td>
                            <td style={{ padding: '12px 8px', fontSize: '13px', color: '#6b7280' }}>{new Date(c.grantedAt).toLocaleString()}</td>
                            <td style={{ padding: '12px 8px', fontSize: '13px', color: '#6b7280' }}>{c.startedAt ? new Date(c.startedAt).toLocaleString() : '-'}</td>
                            <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                {c.active !== false && c.otpVerified && (
                                  <>
                                    <button 
                                      onClick={() => setActiveChatCandidate(c.userEmail)}
                                      className="p-1 text-gray-500 hover:text-blue-600 transition-colors"
                                      title="Live Chat & Terminals"
                                    >
                                      <MessageCircle size={18} />
                                    </button>
                                    <button 
                                      onClick={() => setViewingCandidate(c.userEmail)}
                                      className="p-1 text-gray-500 hover:text-blue-600 transition-colors"
                                      title="View Screen Recording"
                                    >
                                      <Eye size={18} />
                                    </button>
                                  </>
                                )}
                                {c.active !== false && (
                                  <button 
                                    onClick={() => handleRevokeAccess(c.userEmail)}
                                    className="p-1 text-gray-500 hover:text-red-600 transition-colors"
                                    title="Revoke Access"
                                  >
                                    <Trash2 size={18} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* ── RECORDINGS TAB ── */}
        {activeTab === 'recordings' && (
          <div className="ps-section">
            <div className="ps-section-header">
              <div>
                <h2 className="ps-section-title">Video Recordings</h2>
                <p className="ps-section-sub">View screen recordings of candidates who have completed their tests.</p>
              </div>
            </div>

            {!id ? (
              <div className="ps-empty">
                <Film size={36} className="ps-empty-icon"/>
                <p className="ps-empty-title">Save Project First</p>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 24, minHeight: 500 }}>
                {/* Left: Candidates List */}
                <div style={{ width: 280, borderRight: '1px solid #e5e7eb', paddingRight: 16 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 600, color: '#374151', marginBottom: 12 }}>Past Candidates</h3>
                  {recordingCandidates.length === 0 ? (
                    <div style={{ padding: 12, color: '#6b7280', fontSize: 13, background: '#f3f4f6', borderRadius: 8 }}>
                      No candidates have completed recordings yet.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {recordingCandidates.map(email => (
                        <div 
                          key={email}
                          onClick={() => handleSelectRecCandidate(email)}
                          style={{ 
                            padding: '10px 12px', 
                            borderRadius: 8, 
                            cursor: 'pointer',
                            background: selectedRecCandidate === email ? '#e0f2fe' : '#f9fafb',
                            border: `1px solid ${selectedRecCandidate === email ? '#bae6fd' : '#e5e7eb'}`,
                            transition: 'all 0.2s',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between'
                          }}
                        >
                          <span style={{ fontSize: 13, fontWeight: selectedRecCandidate === email ? 600 : 400, color: '#1f2937', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {email}
                          </span>
                          <ChevronRight size={16} color={selectedRecCandidate === email ? '#0284c7' : '#9ca3af'} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right: Recordings / Video Player */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                  {!selectedRecCandidate ? (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#9ca3af' }}>
                      <Film size={48} style={{ marginBottom: 16, opacity: 0.5 }} />
                      <p style={{ fontSize: 14 }}>Select a candidate to view their recordings</p>
                    </div>
                  ) : (
                    <>
                      <h3 style={{ fontSize: 16, fontWeight: 600, color: '#1f2937', marginBottom: 16 }}>
                        Recordings for {selectedRecCandidate}
                      </h3>
                      
                      {loadingRecordings ? (
                        <div style={{ padding: 20, color: '#6b7280', fontSize: 13 }}>Loading recordings...</div>
                      ) : candidateRecordings.length === 0 ? (
                        <div style={{ padding: 20, color: '#6b7280', fontSize: 13, background: '#f3f4f6', borderRadius: 8 }}>
                          No videos found for this candidate.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                          {/* Video Player */}
                          {selectedVideoUrl && (
                            <div style={{ background: '#000', borderRadius: 12, overflow: 'hidden', height: 400, position: 'relative' }}>
                              <video 
                                src={selectedVideoUrl} 
                                controls 
                                autoPlay 
                                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                              />
                            </div>
                          )}

                          {/* Recordings List */}
                          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                            {candidateRecordings.map((rec, idx) => (
                              <div 
                                key={rec.id}
                                onClick={() => handlePlayVideo(rec.s3ChunkKeys?.[0])}
                                style={{
                                  padding: '12px 16px',
                                  background: '#fff',
                                  border: '1px solid #e5e7eb',
                                  borderRadius: 8,
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 12,
                                  boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                                  transition: 'all 0.2s',
                                  width: 250
                                }}
                                className="hover:border-blue-500 hover:shadow-md"
                              >
                                <PlayCircle size={24} color="#3b82f6" />
                                <div>
                                  <div style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Session {idx + 1}</div>
                                  <div style={{ fontSize: 11, color: '#6b7280' }}>
                                    {new Date(rec.startedAt).toLocaleString()} • {Math.floor((rec.durationSeconds || 0) / 60)}m {(rec.durationSeconds || 0) % 60}s
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'resources' && (
          <div className="ps-section">
            <div className="ps-section-header">
              <div>
                <h2 className="ps-section-title">Project Skills & MCP Tools</h2>
                <p className="ps-section-sub">
                  Select reusable entries from your recruiter library for this project only.
                </p>
              </div>
              <span className="ps-resource-autosave">
                <CheckCircle size={15} /> Saved automatically
              </span>
            </div>

            {!resourceProjectId && (
              <div className="ps-resource-save-first">
                Save this challenge before assigning shared skills or MCP tools.
              </div>
            )}

            <div className="ps-resource-guidance">
              <BookOpenCheck size={18} />
              <p>
                Library entries stay available to all your projects. Selecting or clearing an entry here
                changes only <strong>{form.name || 'this challenge'}</strong>.
              </p>
            </div>

            <div className="ps-resource-grid">
              <ProjectResourceGroup
                type="skill"
                resources={resourceLibrary.skills}
                selectedIds={selectedSkillIds}
                disabled={!resourceProjectId}
                onToggle={(resourceId) => {
                  if (!recruiterId || !resourceProjectId) return;
                  toggleProjectResource(recruiterId, resourceProjectId, 'skill', resourceId);
                }}
                onManage={() => navigate('/recruiter/skills')}
              />
              <ProjectResourceGroup
                type="mcpTool"
                resources={resourceLibrary.mcpTools}
                selectedIds={selectedMcpToolIds}
                disabled={!resourceProjectId}
                onToggle={(resourceId) => {
                  if (!recruiterId || !resourceProjectId) return;
                  toggleProjectResource(recruiterId, resourceProjectId, 'mcpTool', resourceId);
                }}
                onManage={() => navigate('/recruiter/mcp-tools')}
              />
            </div>

            <p className="ps-resource-security-note">
              Catalog entries contain names and descriptions only. Configure skill ZIPs, MCP connection
              JSON, credentials, and executable tool permissions in AI Settings.
            </p>
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="ps-section">
            <div className="ps-section-header">
              <div>
                <h2 className="ps-section-title">AI Model Settings</h2>
                <p className="ps-section-sub">Manage LLM configurations for this project's AI Chat.</p>
              </div>
              <button className="ps-add-btn" onClick={() => setIsLlmModalOpen(true)}>
                <Plus size={14} /> Add Config
              </button>
            </div>
            <div className="ps-section-content" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {(!form.llmOptions || form.llmOptions.length === 0) ? (
                <div className="ps-empty" style={{ background: 'transparent' }}>
                  <p className="ps-empty-sub">No AI configurations added yet. Click "Add Config" to create one.</p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
                  {form.llmOptions.map((opt, idx) => (
                    <div key={opt.id || idx} style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16, background: '#fff' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Bot size={18} color="#3b82f6" />
                          <span style={{ fontWeight: 600, color: '#1f2937' }}>{opt.provider.toUpperCase()}</span>
                        </div>
                        <button 
                          onClick={() => {
                            const newOpts = [...(form.llmOptions || [])];
                            newOpts.splice(idx, 1);
                            setForm({ ...form, llmOptions: newOpts });
                          }}
                          style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <div style={{ fontSize: 13, color: '#4b5563', display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div><strong>Model:</strong> {opt.model}</div>
                        <div>
                          <strong>Token allowance:</strong>{' '}
                          {(opt.inputTokenLimit || 131072).toLocaleString()} input
                          {' / '}
                          {(opt.outputTokenLimit || opt.maxTokens || 4096).toLocaleString()} output
                        </div>
                        <div>
                          <strong>Capabilities:</strong>{' '}
                          {(opt.capabilities || ['text']).join(', ')}
                        </div>
                        {opt.capabilities?.includes('action') && (
                          <div>
                            <strong>Tools:</strong>{' '}
                            {opt.allowedTools?.join(', ') || 'None selected'}
                          </div>
                        )}
                        {opt.skillS3Key && <div><strong>Skills:</strong> Configured</div>}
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
        key={form.id || id || 'new'}
        isOpen={isLlmModalOpen}
        draftScope={form.id || id || 'new'}
        canUploadSkills={Boolean(form.id) && !isNew}
        onClose={() => setIsLlmModalOpen(false)}
        onSave={async (config) => {
          let skillS3Key = config.skillS3Key;
          if (config.skillFile) {
            if (!form.id || isNew) {
              toast.error('Save the challenge before uploading a skills ZIP.');
              throw new Error('Project must be saved before uploading skills');
            }
            skillS3Key = await recruiterService.uploadSkillZip(
              form.id,
              config.skillFile,
            );
          }
          const newOpt = {
            id: Math.random().toString(36).substr(2, 9),
            provider: config.provider,
            model: config.model,
            apiKey: config.credentials.apiKey,
            temperature: 0.7,
            capabilities: config.capabilities,
            inputTokenLimit: config.inputTokenLimit,
            outputTokenLimit: config.outputTokenLimit,
            maxTokens: config.outputTokenLimit,
            mcpConfig: config.mcpConfig,
            allowedTools: config.allowedTools,
            skillS3Key,
          };
          setForm(prev => ({
            ...prev,
            llmOptions: [...(prev.llmOptions || []), newOpt]
          }));
          setIsLlmModalOpen(false);
          toast.success("LLM Configuration added. Remember to save the project.");
        }}
      />

      <ScreenRecordingModal 
        isOpen={!!viewingCandidate} 
        onClose={() => setViewingCandidate(null)} 
        projectId={form.id || ''} 
        candidateEmail={viewingCandidate || ''} 
      />

      {activeChatCandidate && (
        <RecruiterChatPanel
          projectId={form.id || ''}
          candidateEmail={activeChatCandidate}
          onClose={() => setActiveChatCandidate(null)}
        />
      )}
    </div>
  );
}
