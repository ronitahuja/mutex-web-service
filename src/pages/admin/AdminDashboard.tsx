import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import type { AdminTenant } from '../../services/adminService';
import type { Project } from '../../types';
import { useAdminStore } from '../../store/adminAuthStore';
import {
  Code2, Plus, Edit2, Trash2, Eye, EyeOff,
  FlaskConical, Clock, Tag, Layers, Zap,
  UserCheck, ShieldCheck, Building2, X, Mail, Lock, User, AlertTriangle, Users
} from 'lucide-react';
import toast from 'react-hot-toast';
import { WorkspaceShell } from '../../components/Layout/WorkspaceShell';

type Tab = 'challenges' | 'admins' | 'tenantAdmins';

const DIFF_COLOR: Record<string, string> = {
  EASY: 'ad-diff--easy', MEDIUM: 'ad-diff--medium', HARD: 'ad-diff--hard',
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { admin, adminLogout, updateAdminProfile } = useAdminStore();

  const [activeTab, setActiveTab] = useState<Tab>('challenges');

  // ── Challenges state ──
  const [projects, setprojects] = useState<Project[]>([]);
  const [loadingT, setLoadingT]   = useState(true);
  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // ── Admins state ──
  const [admins, setAdmins]       = useState<any[]>([]);
  const [loadingA, setLoadingA]   = useState(false);
  const [showAddAdmin, setShowAddAdmin] = useState(false);
  const [editAdminId, setEditAdminId] = useState<string | null>(null);
  const [adminForm, setAdminForm] = useState({ name: '', email: '', password: '' });
  const [savingAdmin, setSavingAdmin] = useState(false);


  // ── Tenant Admins state ──
  const [tenantAdmins, setTenantAdmins] = useState<AdminTenant[]>([]);
  const [loadingTA, setLoadingTA] = useState(false);
  const [showAddTenantAdmin, setShowAddTenantAdmin] = useState(false);
  const [editTaId, setEditTaId] = useState<string | null>(null);
  const [taForm, setTaForm] = useState({ email: '', phone: '', companyName: '', logo: null as File | null });
  const [savingTA, setSavingTA] = useState(false);

  useEffect(() => { loadprojects(); }, []);

  useEffect(() => {
    if (activeTab === 'admins' && admins.length === 0)     loadAdmins();
    if (activeTab === 'tenantAdmins' && tenantAdmins.length === 0) loadTenantAdmins();
  }, [activeTab]);

  // ── loaders ──
  const loadprojects = async () => {
    setLoadingT(true);
    try { setprojects(await adminService.listProjects()); }
    catch { toast.error('Failed to load challenges'); }
    finally { setLoadingT(false); }
  };

  const loadAdmins = async () => {
    setLoadingA(true);
    try { setAdmins(await adminService.listAdmins()); }
    catch { toast.error('Failed to load admins'); }
    finally { setLoadingA(false); }
  };


  const loadTenantAdmins = async () => {
    setLoadingTA(true);
    try { setTenantAdmins(await adminService.listTenantAdmins()); }
    catch { toast.error('Failed to load tenant admins'); }
    finally { setLoadingTA(false); }
  };

  // ── challenge actions ──
  const handleToggle = async (id: string) => {
    try {
      const u = await adminService.toggleActive(id);
      setprojects(ts => ts.map(t => t.id === id ? u : t));
      toast.success((u.status === 'ACTIVE') ? 'Published ✓' : 'Hidden');
    } catch { toast.error('Failed'); }
  };

  const handleDeleteproject = async (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminService.deleteProject(deleteTarget.id);
      setprojects(ts => ts.filter(t => t.id !== deleteTarget.id));
      toast.success(`"${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
    } catch { toast.error('Failed to delete'); }
    finally { setDeleting(false); }
  };

  // ── admin actions ──
  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminForm.email || !adminForm.name || (!editAdminId && !adminForm.password)) { toast.error('Fill all fields'); return; }
    setSavingAdmin(true);
    try {
      if (editAdminId) {
        await adminService.updateAdmin(editAdminId, adminForm.email, adminForm.name, adminForm.password);
        toast.success('Admin updated');
      } else {
        await adminService.addAdmin(adminForm.email, adminForm.password, adminForm.name);
        toast.success('Admin added');
      }
      setAdminForm({ name: '', email: '', password: '' });
      setShowAddAdmin(false);
      setEditAdminId(null);
      loadAdmins();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save admin');
    } finally { setSavingAdmin(false); }
  };

  const handleRemoveAdmin = async (id: string, email: string) => {
    if (!confirm(`Remove admin ${email}?`)) return;
    try {
      await adminService.removeAdmin(id);
      setAdmins(a => a.filter(x => x.id !== id));
      toast.success('Admin removed');
    } catch { toast.error('Failed'); }
  };


  // ── tenant admin actions ──
  const handleAddTenantAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taForm.email || !taForm.phone || !taForm.companyName || (!editTaId && !taForm.logo)) {
      toast.error('Fill all required fields'); return;
    }
    setSavingTA(true);
    try {
      if (editTaId) {
        await adminService.updateTenantAdmin(editTaId, {
          email: taForm.email,
          phone: taForm.phone,
          companyName: taForm.companyName,
          logo: taForm.logo || undefined,
        });
        toast.success('Tenant Admin updated');
      } else {
        await adminService.createTenantAdmin({
          email: taForm.email,
          phone: taForm.phone,
          companyName: taForm.companyName,
          logo: taForm.logo!,
        });
        toast.success('Tenant Admin created');
      }
      setTaForm({ email: '', phone: '', companyName: '', logo: null });
      setShowAddTenantAdmin(false);
      setEditTaId(null);
      loadTenantAdmins();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save tenant admin');
    } finally { setSavingTA(false); }
  };

  const TABS = [
    { id: 'challenges' as Tab, label: 'Challenges', icon: Code2, count: projects.length },
    { id: 'admins'     as Tab, label: 'Admins',      icon: ShieldCheck, count: admins.length },
    { id: 'tenantAdmins' as Tab, label: 'Tenant Admins', icon: Users, count: tenantAdmins.length },
  ];

  return (
    <WorkspaceShell
      eyebrow="Administration"
      title={TABS.find(tab => tab.id === activeTab)?.label || 'Dashboard'}
      userName={admin?.name || 'Admin'}
      userDetail={admin?.email}
      initials={(admin?.name || 'AD').split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase()}
      onBrandClick={() => navigate('/')}
      onLogout={() => { adminLogout(); navigate('/admin/login'); }}
      profileLabel="Platform administrator"
      onUpdateProfile={async (name) => {
        if (!admin) throw new Error('Admin account is unavailable');
        const updated = await adminService.updateAdmin(admin.id, admin.email, name);
        updateAdminProfile({ name: updated.name, email: updated.email });
        toast.success('Profile updated');
      }}
      navigation={[
        {
          label: 'Manage',
          items: TABS.map(tab => ({
            id: tab.id,
            label: tab.label,
            icon: tab.icon,
            active: activeTab === tab.id,
            badge: tab.count || undefined,
            onClick: () => setActiveTab(tab.id),
          })),
        },
      ]}
      topbarActions={(
        <>
          {activeTab === 'challenges' && (
            <button className="ad-create-btn" onClick={() => navigate('/admin/projects/new')}>
              <Plus size={15} /> New Challenge
            </button>
          )}
          {activeTab === 'admins' && (
            <button className="ad-create-btn" onClick={() => {
              setEditAdminId(null);
              setAdminForm({ name: '', email: '', password: '' });
              setShowAddAdmin(true);
            }}>
              <Plus size={15} /> Add Admin
            </button>
          )}
          {activeTab === 'tenantAdmins' && (
            <button className="ad-create-btn" onClick={() => {
              setEditTaId(null);
              setTaForm({ email: '', phone: '', companyName: '', logo: null });
              setShowAddTenantAdmin(true);
            }}>
              <Plus size={15} /> Add Tenant Admin
            </button>
          )}
        </>
      )}
    >
      <div className="ad-body">

        {/* ══════════ CHALLENGES TAB ══════════ */}
        {activeTab === 'challenges' && (
          <>
            <div className="ad-stats">
              {[
                { label: 'Total', value: projects.length, icon: <Layers size={18}/> },
                { label: 'Published', value: projects.filter(t => (t.status === 'ACTIVE')).length, icon: <Eye size={18}/> },
                { label: 'Hidden', value: projects.filter(t => !(t.status === 'ACTIVE')).length, icon: <EyeOff size={18}/> },
                { label: 'Test Cases', value: projects.reduce((s, t) => s + Object.keys(t.testCases || {}).length, 0), icon: <FlaskConical size={18}/> },
              ].map(s => (
                <div key={s.label} className="ad-stat">
                  <div className="ad-stat-icon">{s.icon}</div>
                  <div><div className="ad-stat-value">{s.value}</div><div className="ad-stat-label">{s.label}</div></div>
                </div>
              ))}
            </div>

            <div className="ad-table-wrap">
              <div className="ad-table-header">
                <h2 className="ad-table-title">Practice Challenges</h2>
                <p className="ad-table-sub">Appear in the student challenge list at <code>/practice</code></p>
              </div>
              {loadingT ? <div className="ad-loading">Loading…</div>
              : projects.length === 0 ? (
                <div className="ad-empty">
                  <Zap size={40} className="ad-empty-icon" />
                  <p className="ad-empty-title">No challenges yet</p>
                  <p className="ad-empty-sub">Click "New Challenge" to create the first one.</p>
                  <button className="ad-create-btn" onClick={() => navigate('/admin/projects/new')}>
                    <Plus size={15}/> Create Challenge
                  </button>
                </div>
              ) : (
                <table className="ad-table">
                  <thead><tr>
                    <th>#</th><th>Challenge</th><th>Difficulty</th>
                    <th>Category</th><th>Language</th><th>Tests</th>
                    <th>Time</th><th>Status</th><th />
                  </tr></thead>
                  <tbody>
                    {projects.map((t, i) => (
                      <tr key={t.id} className="ad-row">
                        <td className="ad-td-order">{t.order || i+1}</td>
                        <td className="ad-td-name">
                          <div className="ad-challenge-name">{t.name}</div>
                          <div className="ad-challenge-desc">{t.description}</div>
                          {t.tags?.length > 0 && (
                            <div className="ad-tags">
                              {t.tags.slice(0,3).map(tag => <span key={tag} className="ad-tag"><Tag size={10}/>{tag}</span>)}
                            </div>
                          )}
                        </td>
                        <td><span className={`ad-diff ${DIFF_COLOR[t.difficulty]||''}`}>{t.difficulty}</span></td>
                        <td className="ad-td-text">{t.category}</td>
                        <td className="ad-td-text">{t.languages?.join(', ')}</td>
                        <td><span className="ad-tc-count"><FlaskConical size={12}/>{Object.keys(t.testCases||{}).length}</span></td>
                        <td className="ad-td-text"><Clock size={12} style={{display:'inline',marginRight:4}}/>{t.estimatedMinutes}m</td>
                        <td>
                          <button className={`ad-status-btn ${(t.status === 'ACTIVE')?'ad-status-btn--active':'ad-status-btn--hidden'}`} onClick={()=>handleToggle(t.id)}>
                            {(t.status === 'ACTIVE') ? <><Eye size={11}/>Published</> : <><EyeOff size={11}/>Hidden</>}
                          </button>
                        </td>
                        <td className="ad-td-actions">
                          <button className="ad-action-btn" title="Edit" onClick={()=>navigate(`/admin/templates/${t.id}`)}><Edit2 size={15}/></button>
                          <button className="ad-action-btn ad-action-btn--danger" title="Delete" onClick={()=>handleDeleteproject(t.id,t.name)}><Trash2 size={15}/></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {/* ══════════ ADMINS TAB ══════════ */}
        {activeTab === 'admins' && (
          <div className="ad-table-wrap">
            <div className="ad-table-header">
              <h2 className="ad-table-title">Admin Users</h2>
              <p className="ad-table-sub">Only these users can access <code>/admin</code></p>
            </div>
            {loadingA ? <div className="ad-loading">Loading…</div>
            : admins.length === 0 ? (
              <div className="ad-empty">
                <ShieldCheck size={40} className="ad-empty-icon"/>
                <p className="ad-empty-title">No admins found</p>
              </div>
            ) : (
              <table className="ad-table">
                <thead><tr><th>Name</th><th>Email</th><th>Added By</th><th>Joined</th><th/></tr></thead>
                <tbody>
                  {admins.map(a => (
                    <tr key={a.id} className="ad-row">
                      <td className="ad-td-text" style={{fontWeight:600,color:'#111827'}}><User size={13} style={{marginRight:6,verticalAlign:'middle'}}/>{a.name}</td>
                      <td className="ad-td-text"><Mail size={13} style={{marginRight:6,verticalAlign:'middle'}}/>{a.email}</td>
                      <td className="ad-td-text">{a.createdBy}</td>
                      <td className="ad-td-text">{a.createdAt ? new Date(a.createdAt).toLocaleDateString() : '—'}</td>
                      <td className="ad-td-actions">
                        <button className="ad-action-btn" title="Edit" onClick={() => {
                          setEditAdminId(a.id);
                          setAdminForm({ name: a.name, email: a.email, password: '' });
                          setShowAddAdmin(true);
                        }}><Edit2 size={15}/></button>
                        <button className="ad-action-btn ad-action-btn--danger" title="Remove" onClick={()=>handleRemoveAdmin(a.id,a.email)}><Trash2 size={15}/></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* ══════════ TENANT ADMINS TAB ══════════ */}
        {activeTab === 'tenantAdmins' && (
          <div className="ad-table-wrap">
            <div className="ad-table-header">
              <h2 className="ad-table-title">Tenant Admins</h2>
              <p className="ad-table-sub">Tenant Admins can manage their own recruiters.</p>
            </div>
            {loadingTA ? <div className="ad-loading">Loading…</div>
            : tenantAdmins.length === 0 ? (
              <div className="ad-empty">
                <Users size={40} className="ad-empty-icon"/>
                <p className="ad-empty-title">No tenant admins yet</p>
                <p className="ad-empty-sub">Add tenant admin accounts here.</p>
                <button className="ad-create-btn" onClick={()=>{
                  setEditTaId(null);
                  setTaForm({ email: '', phone: '', companyName: '', logo: null });
                  setShowAddTenantAdmin(true);
                }}><Plus size={15}/>Add First Tenant Admin</button>
              </div>
            ) : (
              <table className="ad-table">
                <thead><tr><th>Logo</th><th>Company</th><th>Email</th><th>Phone</th><th>Verified</th><th>Joined</th><th/></tr></thead>
                <tbody>
                  {tenantAdmins.map(ta => (
                    <tr key={ta.id} className="ad-row">
                      <td className="ad-td-text">
                        <img src={`/api/public/${ta.companyLogoKey}`} alt={ta.companyName} style={{width: 32, height: 32, borderRadius: 4, objectFit: 'cover'}} />
                      </td>
                      <td className="ad-td-text" style={{fontWeight:600,color:'#111827'}}>{ta.companyName}</td>
                      <td className="ad-td-text"><Mail size={13} style={{marginRight:6,verticalAlign:'middle'}}/>{ta.email}</td>
                      <td className="ad-td-text">{ta.phone}</td>
                      <td>
                        <span className={`ad-status-btn ${ta.emailVerified?'ad-status-btn--active':'ad-status-btn--hidden'}`} style={{cursor:'default'}}>
                          {ta.emailVerified ? <><UserCheck size={11}/>Verified</> : 'Unverified'}
                        </span>
                      </td>
                      <td className="ad-td-text">{ta.createdAt ? new Date(ta.createdAt).toLocaleDateString() : '—'}</td>
                      <td className="ad-td-actions">
                        <button className="ad-action-btn" title="Edit" onClick={() => {
                          setEditTaId(ta.id);
                          setTaForm({ email: ta.email, phone: ta.phone, companyName: ta.companyName, logo: null });
                          setShowAddTenantAdmin(true);
                        }}><Edit2 size={15}/></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

      </div>

      {/* ══════════ ADD/EDIT ADMIN MODAL ══════════ */}
      {showAddAdmin && (
        <div className="ad-modal-overlay" onClick={()=>setShowAddAdmin(false)}>
          <div className="ad-modal" onClick={e=>e.stopPropagation()}>
            <div className="ad-modal-header">
              <div className="ad-modal-title-row">
                <ShieldCheck size={20} className="ad-modal-icon"/>
                <h3 className="ad-modal-title">{editAdminId ? 'Edit Admin' : 'Add Admin'}</h3>
              </div>
              <button className="ad-modal-close" onClick={()=>setShowAddAdmin(false)}><X size={18}/></button>
            </div>
            <form onSubmit={handleAddAdmin} className="ad-modal-body">
              <div className="ad-modal-field">
                <label className="ad-modal-label"><User size={13}/> Full Name</label>
                <input className="ad-modal-input" placeholder="Jane Doe" value={adminForm.name} onChange={e=>setAdminForm({...adminForm,name:e.target.value})}/>
              </div>
              <div className="ad-modal-field">
                <label className="ad-modal-label"><Mail size={13}/> Email</label>
                <input className="ad-modal-input" type="email" placeholder="jane@mutex.dev" value={adminForm.email} onChange={e=>setAdminForm({...adminForm,email:e.target.value})}/>
              </div>
              <div className="ad-modal-field">
                <label className="ad-modal-label"><Lock size={13}/> Password</label>
                <input className="ad-modal-input" type="password" placeholder={editAdminId ? 'Leave blank to keep unchanged' : 'Min 8 characters'} value={adminForm.password} onChange={e=>setAdminForm({...adminForm,password:e.target.value})}/>
              </div>
              <div className="ad-modal-footer">
                <button type="button" className="ad-modal-cancel" onClick={()=>setShowAddAdmin(false)}>Cancel</button>
                <button type="submit" className="ad-modal-save" disabled={savingAdmin}>{savingAdmin ? 'Saving…' : (editAdminId ? 'Save Changes' : 'Add Admin')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════ ADD/EDIT TENANT ADMIN MODAL ══════════ */}
      {showAddTenantAdmin && (
        <div className="ad-modal-overlay" onClick={()=>setShowAddTenantAdmin(false)}>
          <div className="ad-modal" onClick={e=>e.stopPropagation()}>
            <div className="ad-modal-header">
              <div className="ad-modal-title-row">
                <Users size={20} className="ad-modal-icon"/>
                <h3 className="ad-modal-title">{editTaId ? 'Edit Tenant Admin' : 'Add Tenant Admin'}</h3>
              </div>
              <button className="ad-modal-close" onClick={()=>setShowAddTenantAdmin(false)}><X size={18}/></button>
            </div>
            <form onSubmit={handleAddTenantAdmin} className="ad-modal-body">
              <div className="ad-modal-field">
                <label className="ad-modal-label"><Mail size={13}/> Email <span className="ps-required">*</span></label>
                <input className="ad-modal-input" type="email" placeholder="admin@company.com" value={taForm.email} onChange={e=>setTaForm({...taForm,email:e.target.value})}/>
              </div>
              <div className="ad-modal-field">
                <label className="ad-modal-label">Phone <span className="ps-required">*</span></label>
                <input className="ad-modal-input" placeholder="+1234567890" value={taForm.phone} onChange={e=>setTaForm({...taForm,phone:e.target.value})}/>
              </div>
              <div className="ad-modal-field">
                <label className="ad-modal-label"><Building2 size={13}/> Company Name <span className="ps-required">*</span></label>
                <input className="ad-modal-input" placeholder="Acme Corp" value={taForm.companyName} onChange={e=>setTaForm({...taForm,companyName:e.target.value})}/>
              </div>
              <div className="ad-modal-field">
                <label className="ad-modal-label">Company Logo {!editTaId && <span className="ps-required">*</span>}</label>
                <input className="ad-modal-input" type="file" accept="image/*" onChange={e=>setTaForm({...taForm,logo: e.target.files?.[0] || null})}/>
                {editTaId && <span style={{fontSize:12,color:'#6b7280',marginTop:4}}>Leave blank to keep existing logo</span>}
              </div>
              <div className="ad-modal-footer">
                <button type="button" className="ad-modal-cancel" onClick={()=>setShowAddTenantAdmin(false)}>Cancel</button>
                <button type="submit" className="ad-modal-save" disabled={savingTA}>{savingTA ? 'Saving…' : (editTaId ? 'Save Changes' : 'Create Tenant Admin')}</button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* ── Delete Challenge Confirmation Modal ── */}
      {deleteTarget && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }} onClick={() => { if (!deleting) setDeleteTarget(null); }}>
          <div style={{
            background: '#fff', borderRadius: 16, padding: 32, width: 440, maxWidth: '90vw',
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
              All <strong>student practice sessions</strong> linked to this challenge will lose access.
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
    </WorkspaceShell>
  );
}
