import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { recruiterService } from '../../services/recruiterService';
import { useAuthStore } from '../../store/authStore';
import type { RecruiterProject } from '../../types';
import {
  Plus, Settings, Code2, FlaskConical,
  Bell, LogOut, Trash2, AlertTriangle
} from 'lucide-react';
import toast from 'react-hot-toast';

const STATUS_COLORS: Record<string, string> = {
  ACTIVE:   'rd-badge--active',
  DRAFT:    'rd-badge--draft',
  ARCHIVED: 'rd-badge--archived',
};

export default function RecruiterDashboard() {
  const [projects, setProjects] = useState<RecruiterProject[]>([]);
  const [loading, setLoading]   = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const navigate  = useNavigate();
  const { user, logout } = useAuthStore();

  useEffect(() => { loadProjects(); }, []);

  const loadProjects = async () => {
    try {
      const data = await recruiterService.getMyProjects();
      setProjects(data);
    } catch {
      setProjects([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await recruiterService.deleteProject(deleteTarget.id);
      setProjects(prev => prev.filter(p => p.id !== deleteTarget.id));
      toast.success(`"${deleteTarget.name}" and all related data deleted`);
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete project');
    } finally {
      setDeleting(false);
    }
  };

  const initials = user
    ? (user as any).name?.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2) || 'R'
    : 'R';

  return (
    <div className="rd-page">
      {/* ── Navbar ── */}
      <header className="rd-nav">
        <div className="rd-nav-inner">
          {/* Brand */}
          <button className="rd-brand" onClick={() => navigate('/')}>
            <div className="rd-brand-icon"><Code2 size={18} /></div>
            <span className="rd-brand-text">mutex</span>
            <span className="rd-brand-badge">Recruiter</span>
          </button>

          {/* Right */}
          <div className="rd-nav-right">
            <button className="rd-icon-btn" title="Notifications"><Bell size={18} /></button>
            <div className="rd-avatar-wrap">
              <button className="rd-avatar" onClick={() => setMenuOpen(v => !v)}>{initials}</button>
              {menuOpen && (
                <div className="rd-dropdown">
                  <div className="rd-dropdown-header">
                    <div className="rd-dropdown-name">{(user as any)?.name || 'Recruiter'}</div>
                    <div className="rd-dropdown-email">{(user as any)?.email || (user as any)?.companyEmail || ''}</div>
                  </div>
                  <div className="rd-dropdown-divider" />
                  <button className="rd-dropdown-item rd-dropdown-item--danger"
                    onClick={() => { logout(); navigate('/'); }}>
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="rd-body">
        {/* ── Sidebar ── */}
        <aside className="rd-sidebar">
          <nav className="rd-sidebar-nav">
            <div className="rd-sidebar-section-label">Workspace</div>
            <button className="rd-sidebar-item rd-sidebar-item--active">
              <Code2 size={16} /> Projects
            </button>
          </nav>
        </aside>

        {/* ── Main ── */}
        <main className="rd-main">
          {/* Header row */}
          <div className="rd-main-header">
            <div>
              <h1 className="rd-main-title">Projects</h1>
              <p className="rd-main-sub">Create and manage coding assessments for candidates.</p>
            </div>
            <button className="rd-create-btn" onClick={() => navigate('/recruiter/projects/new/settings')}>
              <Plus size={16} /> New Project
            </button>
          </div>

          {/* Stats bar */}
          <div className="rd-stats-row">
            {[
              { label: 'Total Projects', value: projects.length },
              { label: 'Active', value: projects.filter(p => p.status === 'ACTIVE').length },
              { label: 'Total Test Cases', value: projects.reduce((s, p) => s + Object.keys(p.testCases || {}).length, 0) },
            ].map(s => (
              <div key={s.label} className="rd-stat-card">
                <div className="rd-stat-value">{s.value}</div>
                <div className="rd-stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Projects table */}
          <div className="rd-table-wrap">
            {loading ? (
              <div className="rd-loading">Loading projects…</div>
            ) : (
              <table className="rd-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Status</th>
                    <th>Test Cases</th>
                    <th>Created</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {projects.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="rd-empty-row">
                        <Plus size={32} className="rd-empty-icon" />
                        <p>No projects yet.</p>
                        <button className="rd-create-btn" onClick={() => navigate('/recruiter/projects/new/settings')}>
                          Create your first project
                        </button>
                      </td>
                    </tr>
                  ) : projects.map(p => (
                    <tr key={p.id}
                      className="rd-row"
                      onClick={() => navigate(`/recruiter/projects/${p.id}/settings`)}
                    >
                      <td className="rd-td-project">
                        <div className="rd-project-name">{p.name}</div>
                        <div className="rd-project-desc">{p.description}</div>
                      </td>
                      <td>
                        <span className={`rd-badge ${STATUS_COLORS[p.status] || ''}`}>{p.status}</span>
                      </td>
                      <td>
                        <div className="rd-tc-count">
                          <FlaskConical size={14} />
                          {Object.keys(p.testCases || {}).length} tests
                        </div>
                      </td>
                      <td className="rd-td-date">
                        {new Date(p.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="rd-td-actions" onClick={e => e.stopPropagation()}>
                        <button
                          className="rd-action-btn"
                          title="Settings"
                          onClick={() => navigate(`/recruiter/projects/${p.id}/settings`)}
                        >
                          <Settings size={16} />
                        </button>
                        <button
                          className="rd-action-btn rd-action-btn--danger"
                          title="Delete Challenge"
                          onClick={() => setDeleteTarget({ id: p.id, name: p.name })}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </main>
      </div>

      {/* Close dropdown on outside click */}
      {menuOpen && <div className="rd-backdrop" onClick={() => setMenuOpen(false)} />}

      {/* ── Delete Confirmation Modal ── */}
      {deleteTarget && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }} onClick={() => { if (!deleting) setDeleteTarget(null); }}>
          <div style={{
            background: '#fff', borderRadius: 16, padding: 32, width: 420, maxWidth: '90vw',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
          }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <AlertTriangle size={22} color="#dc2626" />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#111827' }}>Delete Challenge?</h3>
                <p style={{ margin: 0, fontSize: 13, color: '#6b7280' }}>This action cannot be undone</p>
              </div>
            </div>
            <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, marginBottom: 24 }}>
              You are about to permanently delete <strong>"{deleteTarget.name}"</strong>.
              All <strong>candidate invitation links</strong>, <strong>access records</strong>,
              and <strong>screen recordings</strong> will also be deleted.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                style={{
                  padding: '9px 20px', borderRadius: 8, border: '1px solid #e5e7eb',
                  background: '#fff', color: '#374151', fontWeight: 600, cursor: 'pointer', fontSize: 14
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={deleting}
                style={{
                  padding: '9px 20px', borderRadius: 8, border: 'none',
                  background: '#dc2626', color: '#fff', fontWeight: 600, cursor: 'pointer', fontSize: 14,
                  opacity: deleting ? 0.7 : 1
                }}
              >
                {deleting ? 'Deleting…' : 'Delete Challenge'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
