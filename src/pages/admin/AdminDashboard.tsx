import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import type { AdminRecruiter, AdminTenant } from '../../services/adminService';
import type { Project } from '../../types';
import { useAdminStore } from '../../store/adminAuthStore';
import {
  Code2, Plus, Edit2, Trash2, Eye, EyeOff,
  FlaskConical, Clock, Tag, Layers, Zap, LogOut,
  UserCheck, ShieldCheck, Building2, X, Mail, Lock, User, Globe, AlertTriangle, Users
} from 'lucide-react';
import toast from 'react-hot-toast';

type Tab = 'challenges' | 'admins' | 'recruiters' | 'tenantAdmins';

const DIFF_COLOR: Record<string, string> = {
  EASY: 'ad-diff--easy', MEDIUM: 'ad-diff--medium', HARD: 'ad-diff--hard',
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { admin, adminLogout } = useAdminStore();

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
  const [adminForm, setAdminForm] = useState({ name: '', email: '', password: '' });
  const [savingAdmin, setSavingAdmin] = useState(false);

  // ── Recruiters state ──
  const [recruiters, setRecruiters]   = useState<AdminRecruiter[]>([]);
  const [loadingR, setLoadingR]       = useState(false);
  const [showAddRecruiter, setShowAddRecruiter] = useState(false);
  const [recForm, setRecForm] = useState({ name: '', companyEmail: '', password: '', companyName: '', companyWebsite: '' });
  const [savingRec, setSavingRec] = useState(false);

  // ── Tenant Admins state ──
  const [tenantAdmins, setTenantAdmins] = useState<AdminTenant[]>([]);
  const [loadingTA, setLoadingTA] = useState(false);
  const [showAddTenantAdmin, setShowAddTenantAdmin] = useState(false);
  const [taForm, setTaForm] = useState({ email: '', phone: '', companyName: '', logo: null as File | null });
  const [savingTA, setSavingTA] = useState(false);

  useEffect(() => { loadprojects(); }, []);

  useEffect(() => {
    if (activeTab === 'admins' && admins.length === 0)     loadAdmins();
    if (activeTab === 'recruiters' && recruiters.length === 0) loadRecruiters();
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

  const loadRecruiters = async () => {
    setLoadingR(true);
    try { setRecruiters(await adminService.listRecruiters()); }
    catch { toast.error('Failed to load recruiters'); }
    finally { setLoadingR(false); }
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
    if (!adminForm.email || !adminForm.password || !adminForm.name) { toast.error('Fill all fields'); return; }
    setSavingAdmin(true);
    try {
      await adminService.addAdmin(adminForm.email, adminForm.password, adminForm.name);
      toast.success('Admin added');
      setAdminForm({ name: '', email: '', password: '' });
      setShowAddAdmin(false);
      loadAdmins();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add admin');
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

  // ── recruiter actions ──
  const handleAddRecruiter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recForm.name || !recForm.companyEmail || !recForm.password || !recForm.companyName) {
      toast.error('Fill all required fields'); return;
    }
    setSavingRec(true);
    try {
      await adminService.createRecruiter(recForm);
      toast.success('Recruiter account created');
      setRecForm({ name: '', companyEmail: '', password: '', companyName: '', companyWebsite: '' });
      setShowAddRecruiter(false);
      loadRecruiters();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create recruiter');
    } finally { setSavingRec(false); }
  };

  const handleDeleteRecruiter = async (id: string, email: string) => {
    if (!confirm(`Remove recruiter ${email}?`)) return;
    try {
      await adminService.deleteRecruiter(id);
      setRecruiters(rs => rs.filter(r => r.id !== id));
      toast.success('Recruiter removed');
    } catch { toast.error('Failed'); }
  };

  // ── tenant admin actions ──
  const handleAddTenantAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taForm.email || !taForm.phone || !taForm.companyName || !taForm.logo) {
      toast.error('Fill all required fields including logo'); return;
    }
    setSavingTA(true);
    try {
      await adminService.createTenantAdmin({
        email: taForm.email,
        phone: taForm.phone,
        companyName: taForm.companyName,
        logo: taForm.logo,
      });
      toast.success('Tenant Admin created');
      setTaForm({ email: '', phone: '', companyName: '', logo: null });
      setShowAddTenantAdmin(false);
      loadTenantAdmins();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create tenant admin');
    } finally { setSavingTA(false); }
  };

  const TABS = [
    { id: 'challenges' as Tab, label: 'Challenges', icon: <Code2 size={15} />, count: projects.length },
    { id: 'admins'     as Tab, label: 'Admins',      icon: <ShieldCheck size={15} />, count: admins.length },
    { id: 'tenantAdmins' as Tab, label: 'Tenant Admins', icon: <Users size={15} />, count: tenantAdmins.length },
    { id: 'recruiters' as Tab, label: 'Recruiters',  icon: <Building2 size={15} />,  count: recruiters.length },
  ];

  return (
    <div className="ad-page">
      {/* ── Navbar ── */}
      <header className="ad-nav">
        <div className="ad-nav-inner">
          <div className="ad-brand">
            <div className="ad-brand-icon"><Code2 size={18} /></div>
            <span className="ad-brand-text">mutex</span>
            <span className="ad-brand-chip">Admin</span>
          </div>
          <nav className="ad-nav-links">
            {TABS.map(t => (
              <button key={t.id} className={`ad-nav-link${activeTab === t.id ? ' ad-nav-link--active' : ''}`} onClick={() => setActiveTab(t.id)}>
                {t.icon} {t.label}
                {t.count > 0 && <span className="ad-nav-count">{t.count}</span>}
              </button>
            ))}
          </nav>
          <div className="ad-nav-actions">
            <span className="ad-nav-admin">{admin?.name}</span>
            {activeTab === 'challenges' && (
              <button className="ad-create-btn" onClick={() => navigate('/admin/projects/new')}>
                <Plus size={15} /> New Challenge
              </button>
            )}
            {activeTab === 'admins' && (
              <button className="ad-create-btn" onClick={() => setShowAddAdmin(true)}>
                <Plus size={15} /> Add Admin
              </button>
            )}
            {activeTab === 'recruiters' && (
              <button className="ad-create-btn" onClick={() => setShowAddRecruiter(true)}>
                <Plus size={15} /> Add Recruiter
              </button>
            )}
            {activeTab === 'tenantAdmins' && (
              <button className="ad-create-btn" onClick={() => setShowAddTenantAdmin(true)}>
                <Plus size={15} /> Add Tenant Admin
              </button>
            )}
            <button className="ad-logout-btn" onClick={() => { adminLogout(); navigate('/admin/login'); }} title="Sign out">
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </header>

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
                <button className="ad-create-btn" onClick={()=>setShowAddTenantAdmin(true)}><Plus size={15}/>Add First Tenant Admin</button>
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
                         {/* Optional delete action can be added here */}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* ══════════ RECRUITERS TAB ══════════ */}
        {activeTab === 'recruiters' && (
          <div className="ad-table-wrap">
            <div className="ad-table-header">
              <h2 className="ad-table-title">Recruiter Accounts</h2>
              <p className="ad-table-sub">Recruiters can create private assessments at <code>/recruiter</code></p>
            </div>
            {loadingR ? <div className="ad-loading">Loading…</div>
            : recruiters.length === 0 ? (
              <div className="ad-empty">
                <Building2 size={40} className="ad-empty-icon"/>
                <p className="ad-empty-title">No recruiters yet</p>
                <p className="ad-empty-sub">Add recruiter accounts here — they can log in at <code>/login</code>.</p>
                <button className="ad-create-btn" onClick={()=>setShowAddRecruiter(true)}><Plus size={15}/>Add First Recruiter</button>
              </div>
            ) : (
              <table className="ad-table">
                <thead><tr><th>Name</th><th>Email</th><th>Company</th><th>Verified</th><th>Joined</th><th/></tr></thead>
                <tbody>
                  {recruiters.map(r => (
                    <tr key={r.id} className="ad-row">
                      <td className="ad-td-text" style={{fontWeight:600,color:'#111827'}}><User size={13} style={{marginRight:6,verticalAlign:'middle'}}/>{r.name}</td>
                      <td className="ad-td-text"><Mail size={13} style={{marginRight:6,verticalAlign:'middle'}}/>{r.companyEmail}</td>
                      <td className="ad-td-text"><Building2 size={13} style={{marginRight:6,verticalAlign:'middle'}}/>{r.companyName||'—'}</td>
                      <td>
                        <span className={`ad-status-btn ${r.emailVerified?'ad-status-btn--active':'ad-status-btn--hidden'}`} style={{cursor:'default'}}>
                          {r.emailVerified ? <><UserCheck size={11}/>Verified</> : 'Unverified'}
                        </span>
                      </td>
                      <td className="ad-td-text">{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}</td>
                      <td className="ad-td-actions">
                        <button className="ad-action-btn ad-action-btn--danger" title="Remove" onClick={()=>handleDeleteRecruiter(r.id,r.companyEmail)}><Trash2 size={15}/></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* ══════════ ADD ADMIN MODAL ══════════ */}
      {showAddAdmin && (
        <div className="ad-modal-overlay" onClick={()=>setShowAddAdmin(false)}>
          <div className="ad-modal" onClick={e=>e.stopPropagation()}>
            <div className="ad-modal-header">
              <div className="ad-modal-title-row">
                <ShieldCheck size={20} className="ad-modal-icon"/>
                <h3 className="ad-modal-title">Add Admin</h3>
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
                <input className="ad-modal-input" type="password" placeholder="Min 8 characters" value={adminForm.password} onChange={e=>setAdminForm({...adminForm,password:e.target.value})}/>
              </div>
              <div className="ad-modal-footer">
                <button type="button" className="ad-modal-cancel" onClick={()=>setShowAddAdmin(false)}>Cancel</button>
                <button type="submit" className="ad-modal-save" disabled={savingAdmin}>{savingAdmin?'Adding…':'Add Admin'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════ ADD TENANT ADMIN MODAL ══════════ */}
      {showAddTenantAdmin && (
        <div className="ad-modal-overlay" onClick={()=>setShowAddTenantAdmin(false)}>
          <div className="ad-modal" onClick={e=>e.stopPropagation()}>
            <div className="ad-modal-header">
              <div className="ad-modal-title-row">
                <Users size={20} className="ad-modal-icon"/>
                <h3 className="ad-modal-title">Add Tenant Admin</h3>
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
                <label className="ad-modal-label">Company Logo <span className="ps-required">*</span></label>
                <input className="ad-modal-input" type="file" accept="image/*" onChange={e=>setTaForm({...taForm,logo: e.target.files?.[0] || null})}/>
              </div>
              <div className="ad-modal-footer">
                <button type="button" className="ad-modal-cancel" onClick={()=>setShowAddTenantAdmin(false)}>Cancel</button>
                <button type="submit" className="ad-modal-save" disabled={savingTA}>{savingTA?'Creating…':'Create Tenant Admin'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════ ADD RECRUITER MODAL ══════════ */}
      {showAddRecruiter && (
        <div className="ad-modal-overlay" onClick={()=>setShowAddRecruiter(false)}>
          <div className="ad-modal" onClick={e=>e.stopPropagation()}>
            <div className="ad-modal-header">
              <div className="ad-modal-title-row">
                <Building2 size={20} className="ad-modal-icon"/>
                <h3 className="ad-modal-title">Add Recruiter</h3>
              </div>
              <button className="ad-modal-close" onClick={()=>setShowAddRecruiter(false)}><X size={18}/></button>
            </div>
            <form onSubmit={handleAddRecruiter} className="ad-modal-body">
              <div className="ad-modal-field">
                <label className="ad-modal-label"><User size={13}/> Full Name <span className="ps-required">*</span></label>
                <input className="ad-modal-input" placeholder="John Smith" value={recForm.name} onChange={e=>setRecForm({...recForm,name:e.target.value})}/>
              </div>
              <div className="ad-modal-field">
                <label className="ad-modal-label"><Mail size={13}/> Company Email <span className="ps-required">*</span></label>
                <input className="ad-modal-input" type="email" placeholder="john@company.com" value={recForm.companyEmail} onChange={e=>setRecForm({...recForm,companyEmail:e.target.value})}/>
              </div>
              <div className="ad-modal-field">
                <label className="ad-modal-label"><Lock size={13}/> Password <span className="ps-required">*</span></label>
                <input className="ad-modal-input" type="password" placeholder="Temporary password" value={recForm.password} onChange={e=>setRecForm({...recForm,password:e.target.value})}/>
              </div>
              <div className="ad-modal-field">
                <label className="ad-modal-label"><Building2 size={13}/> Company Name <span className="ps-required">*</span></label>
                <input className="ad-modal-input" placeholder="Acme Corp" value={recForm.companyName} onChange={e=>setRecForm({...recForm,companyName:e.target.value})}/>
              </div>
              <div className="ad-modal-field">
                <label className="ad-modal-label"><Globe size={13}/> Company Website <span className="ps-optional">(optional)</span></label>
                <input className="ad-modal-input" placeholder="https://acme.com" value={recForm.companyWebsite} onChange={e=>setRecForm({...recForm,companyWebsite:e.target.value})}/>
              </div>
              <div className="ad-modal-footer">
                <button type="button" className="ad-modal-cancel" onClick={()=>setShowAddRecruiter(false)}>Cancel</button>
                <button type="submit" className="ad-modal-save" disabled={savingRec}>{savingRec?'Creating…':'Create Recruiter'}</button>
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
    </div>
  );
}
