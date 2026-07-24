import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { tenantAdminService, type Recruiter, type TenantAdminProfile } from '../../services/tenantAdminService';
import { useAuthStore } from '../../store/authStore';
import { Building2, Mail, Plus, Trash2, User, UserCheck, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { WorkspaceShell } from '../../components/Layout/WorkspaceShell';

export default function TenantAdminDashboard() {
  const navigate = useNavigate();
  const { logout, updateUser } = useAuthStore();
  
  const [profile, setProfile] = useState<TenantAdminProfile | null>(null);
  const [recruiters, setRecruiters] = useState<Recruiter[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [showAddRecruiter, setShowAddRecruiter] = useState(false);
  const [recForm, setRecForm] = useState({ name: '', companyEmail: '', password: '' });
  const [savingRec, setSavingRec] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prof, recs] = await Promise.all([
        tenantAdminService.getProfile(),
        tenantAdminService.listRecruiters()
      ]);
      setProfile(prof);
      setRecruiters(recs);
    } catch (err) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddRecruiter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recForm.name || !recForm.companyEmail || !recForm.password) {
      toast.error('Fill all required fields'); return;
    }
    setSavingRec(true);
    try {
      await tenantAdminService.createRecruiter(recForm);
      toast.success('Recruiter created');
      setRecForm({ name: '', companyEmail: '', password: '' });
      setShowAddRecruiter(false);
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create recruiter');
    } finally {
      setSavingRec(false);
    }
  };

  const handleDeleteRecruiter = async (id: string, email: string) => {
    if (!confirm(`Remove recruiter ${email}?`)) return;
    try {
      await tenantAdminService.deleteRecruiter(id);
      setRecruiters(rs => rs.filter(r => r.id !== id));
      toast.success('Recruiter removed');
    } catch {
      toast.error('Failed to remove recruiter');
    }
  };

  if (loading) {
    return <div className="ad-page"><div className="ad-loading">Loading dashboard...</div></div>;
  }

  return (
    <WorkspaceShell
      eyebrow="Organization workspace"
      title="Recruiter accounts"
      userName={profile?.name || profile?.companyName || 'Tenant admin'}
      userDetail={profile?.email}
      initials={(profile?.name || profile?.companyName || 'TA').split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase()}
      onBrandClick={() => navigate('/tenant-admin')}
      onLogout={() => { logout(); navigate('/login?role=tenant-admin', { replace: true }); }}
      profileLabel="Tenant administrator"
      onUpdateProfile={async (name) => {
        const updated = await tenantAdminService.updateProfile(name);
        setProfile(updated);
        updateUser({ name });
        toast.success('Profile updated');
      }}
      navigation={[
        {
          label: 'Manage',
          items: [
            { id: 'recruiters', label: 'Recruiters', icon: Building2, active: true, badge: recruiters.length, onClick: () => navigate('/tenant-admin') },
          ],
        },
      ]}
      topbarActions={(
        <button className="ad-create-btn" onClick={() => setShowAddRecruiter(true)}>
          <Plus size={15} /> Add Recruiter
        </button>
      )}
    >
      <div className="ad-body">
        <div className="ad-table-wrap">
          <div className="ad-table-header">
            <h2 className="ad-table-title">Recruiter Accounts</h2>
            <p className="ad-table-sub">Manage recruiters for your organization.</p>
          </div>
          {recruiters.length === 0 ? (
            <div className="ad-empty">
              <Building2 size={40} className="ad-empty-icon"/>
              <p className="ad-empty-title">No recruiters yet</p>
              <p className="ad-empty-sub">Add recruiter accounts here.</p>
              <button className="ad-create-btn" onClick={()=>setShowAddRecruiter(true)}>
                <Plus size={15}/>Add First Recruiter
              </button>
            </div>
          ) : (
            <table className="ad-table">
              <thead><tr><th>Name</th><th>Email</th><th>Verified</th><th>Joined</th><th/></tr></thead>
              <tbody>
                {recruiters.map(r => (
                  <tr key={r.id} className="ad-row">
                    <td className="ad-td-text" style={{fontWeight:600,color:'#111827'}}><User size={13} style={{marginRight:6,verticalAlign:'middle'}}/>{r.name}</td>
                    <td className="ad-td-text"><Mail size={13} style={{marginRight:6,verticalAlign:'middle'}}/>{r.companyEmail}</td>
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
      </div>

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
                <label className="ad-modal-label"><Mail size={13}/> Email <span className="ps-required">*</span></label>
                <input className="ad-modal-input" type="email" placeholder="john@company.com" value={recForm.companyEmail} onChange={e=>setRecForm({...recForm,companyEmail:e.target.value})}/>
              </div>
              <div className="ad-modal-field">
                <label className="ad-modal-label">Password <span className="ps-required">*</span></label>
                <input className="ad-modal-input" type="password" placeholder="Temporary password" value={recForm.password} onChange={e=>setRecForm({...recForm,password:e.target.value})}/>
              </div>
              <div className="ad-modal-footer">
                <button type="button" className="ad-modal-cancel" onClick={()=>setShowAddRecruiter(false)}>Cancel</button>
                <button type="submit" className="ad-modal-save" disabled={savingRec}>{savingRec?'Creating…':'Create Recruiter'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
