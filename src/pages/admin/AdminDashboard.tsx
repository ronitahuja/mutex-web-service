import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2, Edit2, Lock, Mail, Plus, ShieldCheck, Trash2, User,
  UserCheck, Users, X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';
import { WorkspaceShell } from '../../components/Layout/WorkspaceShell';
import { adminService } from '../../services/adminService';
import type { AdminTenant, AdminUser } from '../../services/adminService';
import { useAdminStore } from '../../store/adminAuthStore';

type Tab = 'admins' | 'tenantAdmins';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { admin, adminLogout, updateAdminProfile } = useAdminStore();
  const [activeTab, setActiveTab] = useState<Tab>('admins');

  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [tenantAdmins, setTenantAdmins] = useState<AdminTenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [initialDataLoaded, setInitialDataLoaded] = useState(false);

  const [showAdminModal, setShowAdminModal] = useState(false);
  const [editAdminId, setEditAdminId] = useState<string | null>(null);
  const [adminForm, setAdminForm] = useState({ name: '', email: '', password: '' });
  const [savingAdmin, setSavingAdmin] = useState(false);

  const [showTenantModal, setShowTenantModal] = useState(false);
  const [editTenantId, setEditTenantId] = useState<string | null>(null);
  const [tenantForm, setTenantForm] = useState({
    email: '', phone: '', companyName: '', logo: null as File | null,
  });
  const [savingTenant, setSavingTenant] = useState(false);

  const loadAdmins = async () => {
    setLoading(true);
    try {
      setAdmins(await adminService.listAdmins());
    } catch {
      toast.error('Failed to load administrators');
    } finally {
      setLoading(false);
    }
  };

  const loadTenantAdmins = async () => {
    setLoading(true);
    try {
      setTenantAdmins(await adminService.listTenantAdmins());
    } catch {
      toast.error('Failed to load tenant administrators');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      const [adminResult, tenantAdminResult] = await Promise.allSettled([
        adminService.listAdmins(),
        adminService.listTenantAdmins(),
      ]);

      if (!cancelled) {
        if (adminResult.status === 'fulfilled') {
          setAdmins(adminResult.value);
        } else {
          toast.error('Failed to load administrators');
        }

        if (tenantAdminResult.status === 'fulfilled') {
          setTenantAdmins(tenantAdminResult.value);
        } else {
          toast.error('Failed to load tenant administrators');
        }

        setLoading(false);
        setInitialDataLoaded(true);
      }
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  const saveAdmin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!adminForm.email || !adminForm.name || (!editAdminId && !adminForm.password)) {
      toast.error('Fill all required fields');
      return;
    }
    setSavingAdmin(true);
    try {
      if (editAdminId) {
        await adminService.updateAdmin(editAdminId, adminForm.email, adminForm.name, adminForm.password || undefined);
        toast.success('Administrator updated');
      } else {
        await adminService.addAdmin(adminForm.email, adminForm.password, adminForm.name);
        toast.success('Administrator added');
      }
      setShowAdminModal(false);
      setEditAdminId(null);
      setAdminForm({ name: '', email: '', password: '' });
      await loadAdmins();
    } catch (error: unknown) {
      toast.error(apiErrorMessage(error, 'Failed to save administrator'));
    } finally {
      setSavingAdmin(false);
    }
  };

  const saveTenant = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!tenantForm.email || !tenantForm.phone || !tenantForm.companyName || (!editTenantId && !tenantForm.logo)) {
      toast.error('Fill all required fields');
      return;
    }
    setSavingTenant(true);
    try {
      if (editTenantId) {
        await adminService.updateTenantAdmin(editTenantId, {
          email: tenantForm.email,
          phone: tenantForm.phone,
          companyName: tenantForm.companyName,
          logo: tenantForm.logo || undefined,
        });
        toast.success('Tenant administrator updated');
      } else {
        await adminService.createTenantAdmin({
          email: tenantForm.email,
          phone: tenantForm.phone,
          companyName: tenantForm.companyName,
          logo: tenantForm.logo!,
        });
        toast.success('Tenant administrator created');
      }
      setShowTenantModal(false);
      setEditTenantId(null);
      setTenantForm({ email: '', phone: '', companyName: '', logo: null });
      await loadTenantAdmins();
    } catch (error: unknown) {
      toast.error(apiErrorMessage(error, 'Failed to save tenant administrator'));
    } finally {
      setSavingTenant(false);
    }
  };

  const tabs = [
    { id: 'admins' as Tab, label: 'Admins', icon: ShieldCheck, count: initialDataLoaded ? admins.length : null },
    { id: 'tenantAdmins' as Tab, label: 'Tenant Admins', icon: Building2, count: initialDataLoaded ? tenantAdmins.length : null },
  ];

  const openCreateModal = () => {
    if (activeTab === 'admins') {
      setEditAdminId(null);
      setAdminForm({ name: '', email: '', password: '' });
      setShowAdminModal(true);
    } else {
      setEditTenantId(null);
      setTenantForm({ email: '', phone: '', companyName: '', logo: null });
      setShowTenantModal(true);
    }
  };

  return (
    <WorkspaceShell
      eyebrow="Administration"
      title={tabs.find(tab => tab.id === activeTab)?.label || 'Dashboard'}
      userName={admin?.name || 'Admin'}
      userDetail={admin?.email}
      initials={(admin?.name || 'AD').split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase()}
      onBrandClick={() => navigate('/admin')}
      onLogout={() => { adminLogout(); navigate('/admin/login', { replace: true }); }}
      profileLabel="Platform administrator"
      onUpdateProfile={async name => {
        if (!admin) throw new Error('Admin account is unavailable');
        const updated = await adminService.updateAdmin(admin.id, admin.email, name);
        updateAdminProfile({ name: updated.name, email: updated.email });
        toast.success('Profile updated');
      }}
      navigation={[{
        label: 'Manage',
        items: tabs.map(tab => ({
          id: tab.id,
          label: tab.label,
          icon: tab.icon,
          active: activeTab === tab.id,
          badge: tab.count || undefined,
          onClick: () => setActiveTab(tab.id),
        })),
      }]}
      topbarActions={(
        <button className="ad-create-btn" onClick={openCreateModal}>
          <Plus size={15} />
          {activeTab === 'admins' ? 'Add Admin' : 'Add Tenant Admin'}
        </button>
      )}
    >
      <div className="ad-body">
        <div className="ad-stats">
          {[
            { label: 'Platform Admins', value: initialDataLoaded ? admins.length : '—', icon: <ShieldCheck size={18} /> },
            { label: 'Tenant Admins', value: initialDataLoaded ? tenantAdmins.length : '—', icon: <Building2 size={18} /> },
          ].map(stat => (
            <div key={stat.label} className="ad-stat">
              <div className="ad-stat-icon">{stat.icon}</div>
              <div><div className="ad-stat-value">{stat.value}</div><div className="ad-stat-label">{stat.label}</div></div>
            </div>
          ))}
        </div>

        {activeTab === 'admins' && (
          <AdminTable
            loading={loading}
            admins={admins}
            onEdit={entry => {
              setEditAdminId(entry.id);
              setAdminForm({ name: entry.name, email: entry.email, password: '' });
              setShowAdminModal(true);
            }}
            onRemove={async entry => {
              if (!confirm(`Remove administrator ${entry.email}?`)) return;
              try {
                await adminService.removeAdmin(entry.id);
                setAdmins(items => items.filter(item => item.id !== entry.id));
                toast.success('Administrator removed');
              } catch {
                toast.error('Failed to remove administrator');
              }
            }}
          />
        )}

        {activeTab === 'tenantAdmins' && (
          <TenantTable
            loading={loading}
            tenants={tenantAdmins}
            onEdit={tenant => {
              setEditTenantId(tenant.id);
              setTenantForm({
                email: tenant.email,
                phone: tenant.phone,
                companyName: tenant.companyName,
                logo: null,
              });
              setShowTenantModal(true);
            }}
          />
        )}
      </div>

      {showAdminModal && (
        <Modal title={editAdminId ? 'Edit Admin' : 'Add Admin'} icon={<ShieldCheck size={20} />} onClose={() => setShowAdminModal(false)}>
          <form onSubmit={saveAdmin} className="ad-modal-body">
            <Field label="Full Name" icon={<User size={13} />}>
              <input className="ad-modal-input" value={adminForm.name} onChange={event => setAdminForm({ ...adminForm, name: event.target.value })} />
            </Field>
            <Field label="Email" icon={<Mail size={13} />}>
              <input className="ad-modal-input" type="email" value={adminForm.email} onChange={event => setAdminForm({ ...adminForm, email: event.target.value })} />
            </Field>
            <Field label="Password" icon={<Lock size={13} />}>
              <input className="ad-modal-input" type="password" placeholder={editAdminId ? 'Leave blank to keep unchanged' : 'Minimum 8 characters'} value={adminForm.password} onChange={event => setAdminForm({ ...adminForm, password: event.target.value })} />
            </Field>
            <ModalActions onCancel={() => setShowAdminModal(false)} saving={savingAdmin} label={editAdminId ? 'Save Changes' : 'Add Admin'} />
          </form>
        </Modal>
      )}

      {showTenantModal && (
        <Modal title={editTenantId ? 'Edit Tenant Admin' : 'Add Tenant Admin'} icon={<Building2 size={20} />} onClose={() => setShowTenantModal(false)}>
          <form onSubmit={saveTenant} className="ad-modal-body">
            <Field label="Email"><input className="ad-modal-input" type="email" value={tenantForm.email} onChange={event => setTenantForm({ ...tenantForm, email: event.target.value })} /></Field>
            <Field label="Phone"><input className="ad-modal-input" value={tenantForm.phone} onChange={event => setTenantForm({ ...tenantForm, phone: event.target.value })} /></Field>
            <Field label="Company Name"><input className="ad-modal-input" value={tenantForm.companyName} onChange={event => setTenantForm({ ...tenantForm, companyName: event.target.value })} /></Field>
            <Field label={editTenantId ? 'Company Logo (optional)' : 'Company Logo'}>
              <input className="ad-modal-input" type="file" accept="image/*" onChange={event => setTenantForm({ ...tenantForm, logo: event.target.files?.[0] || null })} />
            </Field>
            <ModalActions onCancel={() => setShowTenantModal(false)} saving={savingTenant} label={editTenantId ? 'Save Changes' : 'Create Tenant Admin'} />
          </form>
        </Modal>
      )}
    </WorkspaceShell>
  );
}

function AdminTable({ loading, admins, onEdit, onRemove }: {
  loading: boolean; admins: AdminUser[]; onEdit: (admin: AdminUser) => void; onRemove: (admin: AdminUser) => void;
}) {
  return (
    <TableShell title="Platform Administrators" subtitle="Accounts with access to the Mutex platform administration console." loading={loading} empty={admins.length === 0}>
      <table className="ad-table">
        <thead><tr><th>Name</th><th>Email</th><th>Added By</th><th>Joined</th><th /></tr></thead>
        <tbody>{admins.map(entry => (
          <tr key={entry.id} className="ad-row">
            <td className="ad-td-text" style={{ fontWeight: 600, color: '#111827' }}>{entry.name}</td>
            <td className="ad-td-text">{entry.email}</td>
            <td className="ad-td-text">{entry.createdBy || '—'}</td>
            <td className="ad-td-text">{formatDate(entry.createdAt)}</td>
            <td className="ad-td-actions">
              <button className="ad-action-btn" title="Edit" onClick={() => onEdit(entry)}><Edit2 size={15} /></button>
              <button className="ad-action-btn ad-action-btn--danger" title="Remove" onClick={() => onRemove(entry)}><Trash2 size={15} /></button>
            </td>
          </tr>
        ))}</tbody>
      </table>
    </TableShell>
  );
}

function TenantTable({ loading, tenants, onEdit }: {
  loading: boolean; tenants: AdminTenant[]; onEdit: (tenant: AdminTenant) => void;
}) {
  return (
    <TableShell title="Tenant Administrators" subtitle="Organization owners who manage their own recruiter accounts." loading={loading} empty={tenants.length === 0}>
      <table className="ad-table">
        <thead><tr><th>Company</th><th>Email</th><th>Phone</th><th>Status</th><th>Joined</th><th /></tr></thead>
        <tbody>{tenants.map(tenant => (
          <tr key={tenant.id} className="ad-row">
            <td className="ad-td-text" style={{ fontWeight: 600, color: '#111827' }}>{tenant.companyName}</td>
            <td className="ad-td-text">{tenant.email}</td>
            <td className="ad-td-text">{tenant.phone}</td>
            <td><span className={`ad-status-btn ${tenant.emailVerified ? 'ad-status-btn--active' : 'ad-status-btn--hidden'}`}>{tenant.emailVerified ? <><UserCheck size={11} />Verified</> : 'Pending'}</span></td>
            <td className="ad-td-text">{formatDate(tenant.createdAt)}</td>
            <td className="ad-td-actions"><button className="ad-action-btn" title="Edit" onClick={() => onEdit(tenant)}><Edit2 size={15} /></button></td>
          </tr>
        ))}</tbody>
      </table>
    </TableShell>
  );
}

function TableShell({ title, subtitle, loading, empty, children }: {
  title: string; subtitle: string; loading: boolean; empty: boolean; children: React.ReactNode;
}) {
  return (
    <div className="ad-table-wrap">
      <div className="ad-table-header"><h2 className="ad-table-title">{title}</h2><p className="ad-table-sub">{subtitle}</p></div>
      {loading
        ? <div className="ad-loading">Loading…</div>
        : empty
          ? <div className="ad-empty"><Users size={40} className="ad-empty-icon" /><p className="ad-empty-title">No accounts found</p></div>
          : children}
    </div>
  );
}

function Modal({ title, icon, onClose, children }: {
  title: string; icon: React.ReactNode; onClose: () => void; children: React.ReactNode;
}) {
  return (
    <div className="ad-modal-overlay" onClick={onClose}>
      <div className="ad-modal" onClick={event => event.stopPropagation()}>
        <div className="ad-modal-header">
          <div className="ad-modal-title-row"><span className="ad-modal-icon">{icon}</span><h3 className="ad-modal-title">{title}</h3></div>
          <button className="ad-modal-close" onClick={onClose}><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, icon, children }: {
  label: string; icon?: React.ReactNode; children: React.ReactNode;
}) {
  return <div className="ad-modal-field"><label className="ad-modal-label">{icon}{label}</label>{children}</div>;
}

function ModalActions({ onCancel, saving, label }: {
  onCancel: () => void; saving: boolean; label: string;
}) {
  return (
    <div className="ad-modal-footer">
      <button type="button" className="ad-modal-cancel" onClick={onCancel}>Cancel</button>
      <button type="submit" className="ad-modal-save" disabled={saving}>{saving ? 'Saving…' : label}</button>
    </div>
  );
}

function formatDate(value?: string) {
  return value ? new Date(value).toLocaleDateString() : '—';
}

function apiErrorMessage(error: unknown, fallback: string) {
  return axios.isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message || fallback
    : fallback;
}
