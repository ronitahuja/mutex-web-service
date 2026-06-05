import React, { useEffect, useState, useCallback } from 'react';
import JSZip from 'jszip';
import { useNavigate, useParams } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import type { AdminTemplate } from '../../services/adminService';
import {
  ArrowLeft, Save, Plus, Trash2, Edit2, X,
  CheckCircle, Globe, Terminal, FileSearch, ChevronDown, Code2, FlaskConical,
  File, Folder, FolderOpen, ChevronRight, Download,
} from 'lucide-react';
import toast from 'react-hot-toast';


/* â”€â”€ File Explorer â”€â”€ */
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
  templateId: string;
  onDelete: (deletedPaths: string[]) => void;
}> = ({ paths, templateId, onDelete }) => {
  const tree = React.useMemo(() => buildTree(paths), [paths]);
  const [rootExpanded, setRootExpanded] = useState(true);

  // File viewer state
  const [openFile, setOpenFile] = useState<{ path: string; name: string; content: string; loading: boolean } | null>(null);
  const [editedContent, setEditedContent] = useState('');
  const [editedFiles, setEditedFiles] = useState<Record<string, string>>({});

  const handleOpen = useCallback(async (path: string, name: string) => {
    setOpenFile({ path, name, content: '', loading: true });
    try {
      const content = await adminService.getTemplateFileContent(templateId, path);
      const resolved = editedFiles[path] ?? content;
      setOpenFile({ path, name, content: resolved, loading: false });
      setEditedContent(resolved);
    } catch {
      setOpenFile({ path, name, content: '(failed to load)', loading: false });
      setEditedContent('(failed to load)');
    }
  }, [templateId, editedFiles]);

  const handleSaveEdit = () => {
    if (!openFile) return;
    setEditedFiles(prev => ({ ...prev, [openFile.path]: editedContent }));
    setOpenFile(prev => prev ? { ...prev, content: editedContent } : null);
    toast.success('Changes saved locally');
  };

  const handleDownload = async () => {
    const zip = new JSZip();
    for (const filePath of paths) {
      const edited = editedFiles[filePath];
      if (edited !== undefined) {
        zip.file(filePath, edited);
      } else {
        try {
          const content = await adminService.getTemplateFileContent(templateId, filePath);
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
              <div className="vsc-modal-loading">Loadingâ€¦</div>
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

/* â”€â”€ types â”€â”€ */
type TestType = 'http' | 'command' | 'file_exists';
interface TC {
  id: string; name: string; type: TestType;
  method?: string; endpoint?: string; expectedStatus?: number; expectedBodyContains?: string;
  command?: string; expectedExitCode?: number; path?: string; timeoutSeconds?: number;
}
const emptyTC = (): TC => ({
  id: `tc_${Date.now()}`, name: '', type: 'http',
  method: 'GET', endpoint: 'http://localhost:3000/',
  expectedStatus: 200, expectedBodyContains: '',
  command: '', expectedExitCode: 0, path: '', timeoutSeconds: 30,
});

const TYPE_META = {
  http:        { label: 'HTTP',        icon: <Globe size={13}/>,       cls: 'ps-type--http' },
  command:     { label: 'Command',     icon: <Terminal size={13}/>,    cls: 'ps-type--cmd'  },
  file_exists: { label: 'File Exists', icon: <FileSearch size={13}/>, cls: 'ps-type--file' },
};

/* â”€â”€ tabs â”€â”€ */
type Tab = 'info' | 'testcases' | 'files';

const emptyTemplate = (): Partial<AdminTemplate> => ({
  name: '', description: '', readme: '',
  difficulty: 'MEDIUM', category: 'backend', language: 'JavaScript',
  tags: [], dockerImage: 'node:18-alpine', startCommand: 'npm start',
  estimatedMinutes: 45, active: true, order: 0,
  files: [], testCases: {},
});

export default function TemplateEditor() {
  const { id }   = useParams<{ id: string }>();
  const isNew    = id === 'new';
  const navigate = useNavigate();

  const [form, setForm]         = useState<Partial<AdminTemplate>>(emptyTemplate());
  const [activeTab, setTab]     = useState<Tab>('info');
  const [saving, setSaving]     = useState(false);
  const [loading, setLoading]   = useState(!isNew);

  // Test case drawer
  const [testCases, setTestCases]   = useState<TC[]>([]);
  const [editingTC, setEditingTC]   = useState<TC | null>(null);
  const [showDrawer, setShowDrawer] = useState(false);
  const [savingTC, setSavingTC]     = useState(false);

  const [tagsStr, setTagsStr] = useState('');
  const [fileTree, setFileTree] = useState<string[]>([]);

  useEffect(() => {
    if (!isNew && id) {
      Promise.all([
        adminService.getTemplate(id),
        adminService.getTemplateFileTree(id).catch(() => [])
      ]).then(([t, tree]) => {
        setForm({ ...emptyTemplate(), ...t });
        setTagsStr((t.tags || []).join(', '));
        setTestCases(Object.values(t.testCases || {}) as TC[]);
        setFileTree(tree || []);
        setLoading(false);
      }).catch(() => { toast.error('Template not found'); navigate('/admin'); });
    } else {
      setLoading(false);
    }
  }, [id, isNew]);

  /* ── auto-draft: save template when leaving Details tab if isNew ── */
  const handleTabSwitch = async (newTab: Tab) => {
    if (isNew && activeTab === 'info' && newTab !== 'info' && form.name?.trim() && !form.id) {
      try {
        const payload = {
          ...form,
          active: false, // start as hidden/draft
          tags: tagsStr.split(',').map(s => s.trim()).filter(Boolean),
          testCases: Object.fromEntries(testCases.map(t => [t.id, t])),
        };
        const created = await adminService.createTemplate(payload);
        setForm(created);
        navigate(`/admin/templates/${created.id}`, { replace: true });
      } catch {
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

      const currentId = form.id || (id !== 'new' ? id : undefined);
      let finalId: string;
      if (currentId) {
        const updated = await adminService.updateTemplate(currentId, payload);
        setForm(updated);
        setTestCases(Object.values(updated.testCases || {}) as TC[]);
        finalId = currentId;
        if (!silent) toast.success('Saved ✓');
      } else {
        const created = await adminService.createTemplate({ ...payload, active: false });
        setForm(created);
        finalId = created.id;
        navigate(`/admin/templates/${finalId}`, { replace: true });
        if (!silent) toast.success('Draft saved');
      }

      // Upload any in-memory files
      if (form.files && form.files.length > 0) {
        toast.loading('Uploading files...', { id: 'zip' });
        const zip = new JSZip();
        form.files.forEach(f => { if (!f.isDirectory) zip.file(f.path, f.content); });
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        await adminService.uploadTemplateFiles(finalId, zipBlob);
        toast.success('Files uploaded', { id: 'zip' });
      }
    } catch (e: any) {
      toast.error(e.message || 'Save failed');
    } finally { setSaving(false); }
  };

  /* ── publish: make challenge publicly visible to students at /practice ── */
  const handlePublish = async () => {
    if (!form.name?.trim()) { toast.error('Name is required to publish'); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        active: true, // visible to all students
        tags: tagsStr.split(',').map(s => s.trim()).filter(Boolean),
        testCases: Object.fromEntries(testCases.map(t => [t.id, t])),
      };
      const currentId = form.id || (id !== 'new' ? id : undefined);
      let finalId: string;
      if (currentId) {
        const updated = await adminService.updateTemplate(currentId, payload);
        setForm(updated);
        finalId = currentId;
      } else {
        const created = await adminService.createTemplate(payload);
        setForm(created);
        finalId = created.id;
        navigate(`/admin/templates/${finalId}`, { replace: true });
      }

      // Upload any in-memory files
      if (form.files && form.files.length > 0) {
        const zip = new JSZip();
        form.files.forEach(f => { if (!f.isDirectory) zip.file(f.path, f.content); });
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        await adminService.uploadTemplateFiles(finalId, zipBlob);
      }

      toast.success('Challenge published! Students can now see it at /practice.');
    } catch (e: any) {
      toast.error(e.message || 'Publish failed');
    } finally { setSaving(false); }
  };

  /* ── test case CRUD ── */
  const openNew  = () => { setEditingTC(emptyTC()); setShowDrawer(true); };
  const openEdit = (tc: TC) => { setEditingTC({ ...tc }); setShowDrawer(true); };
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
        await adminService.saveTestCase(id, editingTC.id, editingTC);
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
      try { await adminService.deleteTestCase(id, tcId); }
      catch { toast.error('Failed to delete'); }
    }
    toast.success('Removed');
  };

  if (loading) return <div className="ps-loading">Loading…</div>;

  const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'info',      label: 'Details',    icon: <Code2 size={15}/> },
    { id: 'testcases', label: 'Test Cases', icon: <FlaskConical size={15}/> },
    { id: 'files',     label: 'Starter Files', icon: <FileSearch size={15}/> },
  ];

  return (
    <div className="ps-page">
      {/* Top bar */}
      <header className="ps-topbar">
        <button className="ps-back-btn" onClick={() => navigate('/admin')}>
          <ArrowLeft size={16} /> Admin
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
            </button>
          ))}
        </div>
        {/* Action button — Next on all tabs except last, Save on last tab */}
        {(() => {
          const currentIdx = TABS.findIndex(t => t.id === activeTab);
          const isLastTab = currentIdx === TABS.length - 1;
          if (isLastTab) {
            return (
              <button
                className="ps-drawer-save"
                onClick={handlePublish}
                disabled={saving}
                style={{ fontSize: 13, padding: '7px 20px', marginRight: 8, background: form.active ? '#059669' : undefined }}
              >
                {saving ? 'Saving…' : form.active ? '✓ Saved' : 'Save'}
              </button>
            );
          }
          return (
            <button
              className="ps-drawer-save"
              onClick={async () => {
                if (!form.name?.trim()) { toast.error('Please enter a Challenge Name first'); return; }
                await handleSave(true);
                setTab(TABS[currentIdx + 1].id);
              }}
              disabled={saving}
              style={{ fontSize: 13, padding: '7px 20px', marginRight: 8 }}
            >
              {saving ? 'Saving…' : 'Next →'}
            </button>
          );
        })()}
      </div>

      <div className="ps-body">

        {/* ——— INFO TAB ——— */}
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
                        <select className="ps-select" value={form.difficulty || 'MEDIUM'} onChange={e => setForm({ ...form, difficulty: e.target.value })}>
                          <option>EASY</option><option>MEDIUM</option><option>HARD</option>
                        </select>
                        <ChevronDown size={13} className="ps-select-icon" />
                      </div>
                    </div>
                    <div className="ps-field ps-field--sm">
                      <label className="ps-label">Category</label>
                      <div className="ps-select-wrap">
                        <select className="ps-select" value={form.category || 'backend'} onChange={e => setForm({ ...form, category: e.target.value })}>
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
                      <label className="ps-label">Language</label>
                      <div className="ps-select-wrap">
                        <select className="ps-select" value={form.language || 'JavaScript'} onChange={e => setForm({ ...form, language: e.target.value })}>
                          {['JavaScript','TypeScript','Python','Go','Java','Rust','C++'].map(l => <option key={l}>{l}</option>)}
                        </select>
                        <ChevronDown size={13} className="ps-select-icon" />
                      </div>
                    </div>
                    <div className="ps-field ps-field--sm">
                      <label className="ps-label">Est. Minutes</label>
                      <input className="ps-input" type="number" value={form.estimatedMinutes || 45} onChange={e => setForm({ ...form, estimatedMinutes: +e.target.value })} />
                    </div>
                  </div>

                  <div className="ps-field" style={{ marginTop: 14 }}>
                    <label className="ps-label">Docker Image</label>
                    <input className="ps-input ps-input--mono" placeholder="node:18-alpine" value={form.dockerImage || ''} onChange={e => setForm({ ...form, dockerImage: e.target.value })} />
                  </div>
                  <div className="ps-field" style={{ marginTop: 14 }}>
                    <label className="ps-label">Start Command</label>
                    <input className="ps-input ps-input--mono" placeholder="npm start" value={form.startCommand || ''} onChange={e => setForm({ ...form, startCommand: e.target.value })} />
                  </div>
                  <div className="ps-field" style={{ marginTop: 14 }}>
                    <label className="ps-label">Display Order</label>
                    <input className="ps-input" type="number" value={form.order ?? 0} onChange={e => setForm({ ...form, order: +e.target.value })} />
                  </div>

                  <div className="ps-toggle-row" style={{ marginTop: 16 }}>
                    <input type="checkbox" className="ps-checkbox" checked={form.active ?? true} onChange={e => setForm({ ...form, active: e.target.checked })} />
                    <span>Published (visible to students)</span>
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
                      <div className="ps-field-row">
                        <div className="ps-field ps-field--sm">
                          <label className="ps-label">Expected Status</label>
                          <input className="ps-input" type="number" value={editingTC.expectedStatus} onChange={e => setEditingTC({ ...editingTC, expectedStatus: +e.target.value })} />
                        </div>
                        <div className="ps-field ps-field--grow">
                          <label className="ps-label">Expected Output Substring <span className="ps-optional">(optional)</span></label>
                          <input className="ps-input" placeholder='"success": true' value={editingTC.expectedBodyContains} onChange={e => setEditingTC({ ...editingTC, expectedBodyContains: e.target.value })} />
                        </div>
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
                    <div className="ps-field ps-field--sm">
                      <label className="ps-label">Timeout (seconds)</label>
                      <input className="ps-input" type="number" value={editingTC.timeoutSeconds} onChange={e => setEditingTC({ ...editingTC, timeoutSeconds: +e.target.value })} />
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
                          // Auto-save the template to create it in the database
                          const payload = {
                            ...form,
                            tags: tagsStr.split(',').map(s => s.trim()).filter(Boolean),
                            testCases: Object.fromEntries(testCases.map(t => [t.id, t])),
                          };
                          const updated = await adminService.createTemplate(payload);
                          setForm(updated);
                          targetId = updated.id;
                        }
                        
                        await adminService.uploadTemplateFiles(targetId, zipBlob);
                        
                        toast.success(`Uploaded ${fileCount} files successfully`, { id: 'upload' });
                        try {
                          const tree = await adminService.getTemplateFileTree(targetId);
                          setFileTree(tree || []);
                        } catch (e) {
                          console.error('Failed to refresh tree', e);
                        }
                        // KEY FIX: If this is a new template, navigate to its real URL.
                        // This means on refresh, the browser loads /admin/templates/{id}
                        // which triggers useEffect to load from DB (where stub was saved).
                        if (isNew) {
                          navigate(`/admin/templates/${targetId}`, { replace: true });
                        }
                      } catch (err) {
                        console.error('Upload failed', err);
                        toast.error('Failed to upload folder', { id: 'upload' });
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
                <button className="ps-add-btn" onClick={() => {
                  const path = prompt('File path (e.g. src/server.js):');
                  if (!path) return;
                  setForm(f => ({ ...f, files: [...(f.files || []), { path, content: '', language: 'javascript', isDirectory: false }] }));
                }}><Plus size={14}/> Add File</button>
              </div>
            </div>
            <div className="ad-file-list">
              {fileTree.length > 0 && (
                <SimpleFileExplorer paths={fileTree} templateId={form.id || id || ""} onDelete={(deletedPaths) => { setFileTree(prev => prev.filter(p => !deletedPaths.includes(p))); }} />
              )}
              
              {fileTree.length > 0 && form.files && form.files.length > 0 && (
                <h3 className="ps-section-title" style={{ marginTop: '24px', fontSize: '14px' }}>Manual Override Files</h3>
              )}

              {(form.files || []).length === 0 && fileTree.length === 0 ? (
                <div className="ps-empty">
                  <FileSearch size={36} className="ps-empty-icon"/>
                  <p className="ps-empty-title">No starter files yet</p>
                  <p className="ps-empty-sub">Add files that contain the buggy code students need to fix.</p>
                </div>
              ) : (form.files || []).map((file, i) => (
                <div key={i} className="ad-file-card">
                  <div className="ad-file-header">
                    <code className="ad-file-path">{file.path}</code>
                    <button className="ps-tc-btn ps-tc-btn--danger" onClick={() =>
                      setForm(f => ({ ...f, files: f.files?.filter((_, j) => j !== i) }))
                    }><Trash2 size={13}/></button>
                  </div>
                  <textarea
                    className="ps-input ps-input--mono ad-file-editor"
                    rows={12}
                    value={file.content}
                    onChange={e => setForm(f => ({
                      ...f,
                      files: f.files?.map((fl, j) => j === i ? { ...fl, content: e.target.value } : fl)
                    }))}
                    placeholder="// file content..."
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
