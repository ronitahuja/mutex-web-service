import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2, Check, ChevronDown, Edit2, Lock, Mail, Palette,
  Plus, Power, PowerOff, Search, ShieldCheck, Trash2, Upload,
  User, UserCheck, Users, X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';
import { WorkspaceShell } from '../../components/Layout/WorkspaceShell';
import {
  DataTable,
  type DataTableColumn,
  type DataTableFilter,
  type DataTableServerPagination,
} from '../../components/ui/DataTable';
import {
  adminService,
  getAdminTenantLogoUrl,
} from '../../services/adminService';
import type {
  AdminTenant,
  AdminTenantSettings,
  AdminUser,
} from '../../services/adminService';
import { useAdminStore } from '../../store/adminAuthStore';
import {
  DEFAULT_TENANT_THEME_COLOR,
  normalizeTenantThemeColor,
  TENANT_THEME_OPTIONS,
} from '../../utils/tenantTheme';
import type { PageResponse } from '../../types';
import { useServerTable } from '../../hooks/useServerTable';
import { emptyPage } from '../../utils/pagination';
import {
  getTenantHostname,
  TENANT_ROOT_DOMAIN,
} from '../../utils/tenantHost';
import {
  readReloadDraft,
  useReloadDraft,
} from '../../hooks/useReloadDraft';

type Tab = 'admins' | 'tenants' | 'tenantAdmins';

type TenantAdminFormState = {
  name: string;
  email: string;
  phone: string;
  tenantId: string;
};

type TenantFormState = {
  companyName: string;
  subdomain: string;
  themeColor: string;
  logo: File | null;
  existingLogoKey: string;
};

type AdminDashboardDraft = {
  activeTab: Tab;
  showAdminModal: boolean;
  editAdminId: string | null;
  adminForm: {
    name: string;
    email: string;
  };
  showTenantAdminModal: boolean;
  editTenantAdminId: string | null;
  tenantAdminForm: TenantAdminFormState;
  showTenantModal: boolean;
  editTenantId: string | null;
  tenantForm: Omit<TenantFormState, 'logo'>;
};

const emptyTenantAdminForm = (): TenantAdminFormState => ({
  name: '',
  email: '',
  phone: '',
  tenantId: '',
});

const emptyTenantForm = (): TenantFormState => ({
  companyName: '',
  subdomain: '',
  themeColor: DEFAULT_TENANT_THEME_COLOR,
  logo: null,
  existingLogoKey: '',
});

const emptyAdminDashboardDraft = (): AdminDashboardDraft => ({
  activeTab: 'admins',
  showAdminModal: false,
  editAdminId: null,
  adminForm: { name: '', email: '' },
  showTenantAdminModal: false,
  editTenantAdminId: null,
  tenantAdminForm: emptyTenantAdminForm(),
  showTenantModal: false,
  editTenantId: null,
  tenantForm: {
    companyName: '',
    subdomain: '',
    themeColor: DEFAULT_TENANT_THEME_COLOR,
    existingLogoKey: '',
  },
});

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { admin, adminLogout, updateAdminProfile } = useAdminStore();
  const dashboardDraftKey = `mutex:admin-dashboard-form:${
    admin?.id || admin?.email || 'anonymous'
  }`;
  const [initialDashboardDraft] = useState(() => readReloadDraft(
    dashboardDraftKey,
    emptyAdminDashboardDraft(),
  ));
  const [activeTab, setActiveTab] = useState<Tab>(
    initialDashboardDraft.activeTab,
  );

  const [adminsPage, setAdminsPage] = useState<PageResponse<AdminUser>>(
    emptyPage(),
  );
  const [tenantsPage, setTenantsPage] =
    useState<PageResponse<AdminTenantSettings>>(emptyPage());
  const [tenantAdminsPage, setTenantAdminsPage] =
    useState<PageResponse<AdminTenant>>(emptyPage());
  const [loading, setLoading] = useState(true);
  const [summaryCounts, setSummaryCounts] = useState<Record<Tab, number | null>>({
    admins: null,
    tenants: null,
    tenantAdmins: null,
  });
  const adminTable = useServerTable({
    initialSortBy: 'createdAt',
    initialSortDirection: 'desc',
  });
  const tenantTable = useServerTable({
    initialSortBy: 'companyName',
    initialSortDirection: 'asc',
  });
  const tenantAdminTable = useServerTable({
    initialSortBy: 'createdAt',
    initialSortDirection: 'desc',
  });

  const [showAdminModal, setShowAdminModal] = useState(
    initialDashboardDraft.showAdminModal,
  );
  const [editAdminId, setEditAdminId] = useState<string | null>(
    initialDashboardDraft.editAdminId,
  );
  const [adminForm, setAdminForm] = useState({
    ...initialDashboardDraft.adminForm,
    password: '',
  });
  const [savingAdmin, setSavingAdmin] = useState(false);

  const [showTenantAdminModal, setShowTenantAdminModal] = useState(
    initialDashboardDraft.showTenantAdminModal,
  );
  const [editTenantAdminId, setEditTenantAdminId] =
    useState<string | null>(initialDashboardDraft.editTenantAdminId);
  const [tenantAdminForm, setTenantAdminForm] =
    useState<TenantAdminFormState>(
      initialDashboardDraft.tenantAdminForm,
    );
  const [savingTenantAdmin, setSavingTenantAdmin] = useState(false);

  const [showTenantModal, setShowTenantModal] = useState(
    initialDashboardDraft.showTenantModal,
  );
  const [editTenantId, setEditTenantId] = useState<string | null>(
    initialDashboardDraft.editTenantId,
  );
  const [tenantForm, setTenantForm] = useState<TenantFormState>({
    ...initialDashboardDraft.tenantForm,
    logo: null,
  });
  const [savingTenant, setSavingTenant] = useState(false);
  const persistedDashboardDraft = useMemo<AdminDashboardDraft>(() => ({
    activeTab,
    showAdminModal,
    editAdminId,
    adminForm: {
      name: adminForm.name,
      email: adminForm.email,
    },
    showTenantAdminModal,
    editTenantAdminId,
    tenantAdminForm,
    showTenantModal,
    editTenantId,
    tenantForm: {
      companyName: tenantForm.companyName,
      subdomain: tenantForm.subdomain,
      themeColor: tenantForm.themeColor,
      existingLogoKey: tenantForm.existingLogoKey,
    },
  }), [
    activeTab,
    adminForm.email,
    adminForm.name,
    editAdminId,
    editTenantAdminId,
    editTenantId,
    showAdminModal,
    showTenantAdminModal,
    showTenantModal,
    tenantAdminForm,
    tenantForm.companyName,
    tenantForm.subdomain,
    tenantForm.existingLogoKey,
    tenantForm.themeColor,
  ]);
  useReloadDraft(dashboardDraftKey, persistedDashboardDraft);
  const selectedLogoPreviewUrl = useMemo(
    () => tenantForm.logo
      ? URL.createObjectURL(tenantForm.logo)
      : undefined,
    [tenantForm.logo],
  );
  const tenantLogoPreviewUrl = selectedLogoPreviewUrl
    ?? getAdminTenantLogoUrl(tenantForm.existingLogoKey);

  useEffect(() => () => {
    if (selectedLogoPreviewUrl) {
      URL.revokeObjectURL(selectedLogoPreviewUrl);
    }
  }, [selectedLogoPreviewUrl]);

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    try {
      const page = await adminService.listAdmins(adminTable.request);
      setAdminsPage(page);
      setSummaryCounts(current => ({
        ...current,
        admins: page.totalElements,
      }));
      adminTable.controls.setPageWithinTotal(page.totalPages);
    } catch {
      toast.error('Failed to load administrators');
    } finally {
      setLoading(false);
    }
  }, [adminTable.controls, adminTable.request]);

  const loadTenantAdmins = useCallback(async () => {
    setLoading(true);
    try {
      const page = await adminService.listTenantAdmins(
        tenantAdminTable.request,
      );
      setTenantAdminsPage(page);
      setSummaryCounts(current => ({
        ...current,
        tenantAdmins: page.totalElements,
      }));
      tenantAdminTable.controls.setPageWithinTotal(page.totalPages);
    } catch {
      toast.error('Failed to load tenant administrators');
    } finally {
      setLoading(false);
    }
  }, [tenantAdminTable.controls, tenantAdminTable.request]);

  const loadTenants = useCallback(async () => {
    setLoading(true);
    try {
      const page = await adminService.listTenants(tenantTable.request);
      setTenantsPage(page);
      setSummaryCounts(current => ({
        ...current,
        tenants: page.totalElements,
      }));
      tenantTable.controls.setPageWithinTotal(page.totalPages);
    } catch {
      toast.error('Failed to load tenants');
    } finally {
      setLoading(false);
    }
  }, [tenantTable.controls, tenantTable.request]);

  const loadSummaryCounts = useCallback(async () => {
    const countRequest = { page: 0, size: 1 };
    const [adminsResult, tenantsResult, tenantAdminsResult] =
      await Promise.allSettled([
        adminService.listAdmins(countRequest),
        adminService.listTenants(countRequest),
        adminService.listTenantAdmins(countRequest),
      ]);

    setSummaryCounts(current => ({
      admins: adminsResult.status === 'fulfilled'
        ? adminsResult.value.totalElements
        : current.admins,
      tenants: tenantsResult.status === 'fulfilled'
        ? tenantsResult.value.totalElements
        : current.tenants,
      tenantAdmins: tenantAdminsResult.status === 'fulfilled'
        ? tenantAdminsResult.value.totalElements
        : current.tenantAdmins,
    }));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSummaryCounts();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSummaryCounts]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (activeTab === 'admins') {
        void loadAdmins();
      } else if (activeTab === 'tenants') {
        void loadTenants();
      } else {
        void loadTenantAdmins();
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [
    activeTab,
    loadAdmins,
    loadTenantAdmins,
    loadTenants,
  ]);

  const admins = adminsPage.items;
  const tenants = tenantsPage.items;
  const tenantAdmins = tenantAdminsPage.items;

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

  const saveTenantAdmin = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = tenantAdminForm.name.trim();
    const email = tenantAdminForm.email.trim();
    const phone = tenantAdminForm.phone.trim();
    const tenantId = tenantAdminForm.tenantId.trim();
    if (!name || !email || !phone || !tenantId) {
      toast.error('Fill all required fields');
      return;
    }
    setSavingTenantAdmin(true);
    try {
      if (editTenantAdminId) {
        await adminService.updateTenantAdmin(editTenantAdminId, {
          name,
          email,
          phone,
          tenantId,
        });
        toast.success('Tenant administrator updated');
      } else {
        await adminService.createTenantAdmin({
          name,
          email,
          phone,
          tenantId,
        });
        toast.success('Tenant administrator created');
      }
      setShowTenantAdminModal(false);
      setEditTenantAdminId(null);
      setTenantAdminForm(emptyTenantAdminForm());
      await Promise.all([loadTenantAdmins(), loadTenants()]);
    } catch (error: unknown) {
      toast.error(apiErrorMessage(error, 'Failed to save tenant administrator'));
    } finally {
      setSavingTenantAdmin(false);
    }
  };

  const saveTenant = async (event: React.FormEvent) => {
    event.preventDefault();
    const companyName = tenantForm.companyName.trim();
    const subdomain = tenantForm.subdomain.trim().toLowerCase();
    const hasLogo = Boolean(
      tenantForm.logo || tenantForm.existingLogoKey,
    );
    if (!companyName || !subdomain || !tenantForm.themeColor || !hasLogo) {
      toast.error('Fill all required fields');
      return;
    }
    setSavingTenant(true);
    try {
      if (editTenantId) {
        await adminService.updateTenant(editTenantId, {
          companyName,
          subdomain,
          themeColor: tenantForm.themeColor,
          logo: tenantForm.logo || undefined,
        });
        toast.success('Tenant settings updated');
      } else {
        await adminService.createTenant({
          companyName,
          subdomain,
          themeColor: tenantForm.themeColor,
          logo: tenantForm.logo!,
        });
        toast.success('Tenant created');
      }
      setShowTenantModal(false);
      setEditTenantId(null);
      setTenantForm(emptyTenantForm());
      await Promise.all([loadTenants(), loadTenantAdmins()]);
    } catch (error: unknown) {
      toast.error(apiErrorMessage(error, 'Failed to save tenant'));
    } finally {
      setSavingTenant(false);
    }
  };

  const updateTenantActivation = async (
    tenant: AdminTenantSettings,
  ) => {
    const nextActive = !tenant.tenantActive;
    const confirmed = nextActive
      ? confirm(
          `Activate ${tenant.companyName}? Its tenant administrators and recruiters will regain access.`,
        )
      : confirm(
          `Deactivate ${tenant.companyName}? This immediately blocks all ${tenant.numberOfAdmins} tenant administrator${tenant.numberOfAdmins === 1 ? '' : 's'} and every recruiter in this tenant.`,
        );
    if (!confirmed) return;

    try {
      await adminService.setTenantActive(
        tenant.id,
        nextActive,
      );
      await Promise.all([loadTenants(), loadTenantAdmins()]);
      toast.success(
        nextActive ? 'Tenant activated' : 'Tenant deactivated',
      );
    } catch (error: unknown) {
      toast.error(apiErrorMessage(
        error,
        `Failed to ${nextActive ? 'activate' : 'deactivate'} tenant`,
      ));
    }
  };

  const deactivateTenantAdmin = async (tenant: AdminTenant) => {
    const isOnlyAdmin = tenant.numberOfAdmins <= 1;
    const message = isOnlyAdmin
      ? `${tenant.name} is the only tenant administrator for ${tenant.companyName}. Removing this account will deactivate the tenant and block every tenant administrator and recruiter. Continue?`
      : `Remove tenant administrator ${tenant.name}? ${tenant.numberOfAdmins - 1} active administrator${tenant.numberOfAdmins - 1 === 1 ? '' : 's'} will remain for ${tenant.companyName}.`;
    if (!confirm(message)) return;

    try {
      await adminService.deactivateTenantAdmin(tenant.id);
      await loadTenantAdmins();
      toast.success(
        isOnlyAdmin
          ? 'Administrator removed and tenant deactivated'
          : 'Tenant administrator removed',
      );
    } catch (error: unknown) {
      toast.error(apiErrorMessage(
        error,
        'Failed to remove tenant administrator',
      ));
    }
  };

  const tabs = [
    { id: 'admins' as Tab, label: 'Admins', icon: ShieldCheck, count: summaryCounts.admins },
    { id: 'tenants' as Tab, label: 'Tenants', icon: Building2, count: summaryCounts.tenants },
    { id: 'tenantAdmins' as Tab, label: 'Tenant Admins', icon: UserCheck, count: summaryCounts.tenantAdmins },
  ];

  const openCreateModal = () => {
    if (activeTab === 'admins') {
      setEditAdminId(null);
      setAdminForm({ name: '', email: '', password: '' });
      setShowAdminModal(true);
    } else if (activeTab === 'tenants') {
      setEditTenantId(null);
      setTenantForm(emptyTenantForm());
      setShowTenantModal(true);
    } else {
      setEditTenantAdminId(null);
      setTenantAdminForm(emptyTenantAdminForm());
      setShowTenantAdminModal(true);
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
          <span className="mw-action-label">
            {activeTab === 'admins'
              ? 'Add Admin'
              : activeTab === 'tenants'
                ? 'Create Tenant'
                : 'Add Tenant Admin'}
          </span>
        </button>
      )}
    >
      <div className="ad-body">
        <div className="ad-stats">
          {[
            { label: 'Platform Admins', value: summaryCounts.admins ?? '—', icon: <ShieldCheck size={18} /> },
            { label: 'Tenants', value: summaryCounts.tenants ?? '—', icon: <Building2 size={18} /> },
            { label: 'Tenant Admins', value: summaryCounts.tenantAdmins ?? '—', icon: <UserCheck size={18} /> },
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
            serverPagination={adminTable.controls.forPage(
              adminsPage.totalElements,
              adminsPage.totalPages,
            )}
            onEdit={entry => {
              setEditAdminId(entry.id);
              setAdminForm({ name: entry.name, email: entry.email, password: '' });
              setShowAdminModal(true);
            }}
            onRemove={async entry => {
              if (!confirm(`Remove administrator ${entry.email}?`)) return;
              try {
                await adminService.removeAdmin(entry.id);
                await loadAdmins();
                toast.success('Administrator removed');
              } catch {
                toast.error('Failed to remove administrator');
              }
            }}
          />
        )}

        {activeTab === 'tenants' && (
          <TenantDirectoryTable
            loading={loading}
            tenants={tenants}
            serverPagination={tenantTable.controls.forPage(
              tenantsPage.totalElements,
              tenantsPage.totalPages,
            )}
            onToggleTenant={updateTenantActivation}
            onEdit={tenant => {
              setEditTenantId(tenant.id);
              setTenantForm({
                companyName: tenant.companyName,
                subdomain: tenant.subdomain,
                themeColor: normalizeTenantThemeColor(
                  tenant.themeColor,
                ),
                logo: null,
                existingLogoKey: tenant.companyLogoKey,
              });
              setShowTenantModal(true);
            }}
          />
        )}

        {activeTab === 'tenantAdmins' && (
          <TenantAdminTable
            loading={loading}
            tenants={tenantAdmins}
            serverPagination={tenantAdminTable.controls.forPage(
              tenantAdminsPage.totalElements,
              tenantAdminsPage.totalPages,
            )}
            onRemove={deactivateTenantAdmin}
            onEdit={tenant => {
              setEditTenantAdminId(tenant.id);
              setTenantAdminForm({
                name: tenant.name || '',
                email: tenant.email,
                phone: tenant.phone,
                tenantId: tenant.tenantId,
              });
              setShowTenantAdminModal(true);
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

      {showTenantAdminModal && (
        <Modal
          title={editTenantAdminId
            ? 'Edit Tenant Admin'
            : 'Add Tenant Admin'}
          icon={<UserCheck size={20} />}
          onClose={() => setShowTenantAdminModal(false)}
        >
          <form onSubmit={saveTenantAdmin} className="ad-modal-body">
            <Field label="Tenant Admin Name" icon={<User size={13} />} required>
              <input
                className="ad-modal-input"
                aria-label="Tenant administrator name"
                autoComplete="name"
                maxLength={120}
                required
                value={tenantAdminForm.name}
                onChange={event => setTenantAdminForm({
                  ...tenantAdminForm,
                  name: event.target.value,
                })}
              />
            </Field>
            <Field label="Email" icon={<Mail size={13} />} required>
              <input
                className="ad-modal-input"
                type="email"
                aria-label="Tenant administrator email"
                autoComplete="email"
                maxLength={254}
                required
                value={tenantAdminForm.email}
                onChange={event => setTenantAdminForm({
                  ...tenantAdminForm,
                  email: event.target.value,
                })}
              />
            </Field>
            <Field label="Phone" required>
              <input
                className="ad-modal-input"
                type="tel"
                aria-label="Tenant phone number"
                autoComplete="tel"
                maxLength={30}
                required
                value={tenantAdminForm.phone}
                onChange={event => setTenantAdminForm({
                  ...tenantAdminForm,
                  phone: event.target.value,
                })}
              />
            </Field>
            <Field label="Tenant" icon={<Building2 size={13} />} required>
              <TenantSearchSelect
                tenants={tenants}
                value={tenantAdminForm.tenantId}
                onChange={tenantId => setTenantAdminForm({
                  ...tenantAdminForm,
                  tenantId,
                })}
              />
            </Field>
            <ModalActions
              onCancel={() => setShowTenantAdminModal(false)}
              saving={savingTenantAdmin}
              label={editTenantAdminId
                ? 'Save Changes'
                : 'Add Tenant Admin'}
            />
          </form>
        </Modal>
      )}

      {showTenantModal && (
        <Modal
          title={editTenantId ? 'Edit Tenant' : 'Create Tenant'}
          icon={<Building2 size={20} />}
          onClose={() => setShowTenantModal(false)}
        >
          <form onSubmit={saveTenant} className="ad-modal-body">
            <Field label="Company Name" icon={<Building2 size={13} />} required>
              <input
                className="ad-modal-input"
                aria-label="Company name"
                autoComplete="organization"
                maxLength={160}
                required
                value={tenantForm.companyName}
                onChange={event => setTenantForm({
                  ...tenantForm,
                  companyName: event.target.value,
                })}
              />
            </Field>
            <Field label="Tenant Subdomain" required>
              <div className="ad-subdomain-field">
                <input
                  className="ad-modal-input"
                  aria-label="Tenant subdomain"
                  autoCapitalize="none"
                  autoCorrect="off"
                  maxLength={63}
                  pattern="[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?"
                  placeholder="acme"
                  required
                  value={tenantForm.subdomain}
                  onChange={event => setTenantForm({
                    ...tenantForm,
                    subdomain: event.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9-]/g, ''),
                  })}
                />
                <span>.{TENANT_ROOT_DOMAIN}</span>
              </div>
            </Field>
            <Field label="Company Logo" required>
              <div className="ad-logo-field">
                <span className="ad-logo-preview">
                  {tenantLogoPreviewUrl ? (
                    <img
                      src={tenantLogoPreviewUrl}
                      alt={`${tenantForm.companyName || 'Company'} logo preview`}
                    />
                  ) : (
                    <Building2 size={22} aria-hidden="true" />
                  )}
                </span>
                <span className="ad-logo-copy">
                  <strong>
                    {tenantForm.logo
                      ? tenantForm.logo.name
                      : tenantForm.existingLogoKey
                        ? 'Current logo uploaded'
                        : 'Choose a company logo'}
                  </strong>
                  <small>
                    {tenantForm.existingLogoKey && !tenantForm.logo
                      ? 'The saved logo will be kept unless you replace it.'
                      : 'PNG, JPG, GIF, WebP, or SVG.'}
                  </small>
                  <input
                    id="tenant-company-logo"
                    className="ad-logo-input"
                    type="file"
                    accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
                    required={!tenantForm.existingLogoKey}
                    onChange={event => setTenantForm({
                      ...tenantForm,
                      logo: event.target.files?.[0] || null,
                    })}
                  />
                  <label
                    className="ad-logo-upload"
                    htmlFor="tenant-company-logo"
                  >
                    <Upload size={14} aria-hidden="true" />
                    {tenantForm.existingLogoKey
                      ? 'Replace logo'
                      : 'Choose logo'}
                  </label>
                </span>
              </div>
            </Field>
            <Field label="Theme" icon={<Palette size={13} />} required>
              <fieldset className="ad-theme-options">
                <legend>
                  Select the accent color used in this tenant workspace.
                </legend>
                <div className="ad-theme-grid">
                  {TENANT_THEME_OPTIONS.map(theme => (
                    <label
                      className={`ad-theme-option${
                        tenantForm.themeColor === theme.primary
                          ? ' ad-theme-option--selected'
                          : ''
                      }`}
                      key={theme.primary}
                      style={{
                        '--theme-option-color': theme.primary,
                        '--theme-option-container':
                          theme.primaryContainer,
                      } as React.CSSProperties}
                    >
                      <input
                        type="radio"
                        name="tenant-theme"
                        value={theme.primary}
                        required
                        checked={
                          tenantForm.themeColor === theme.primary
                        }
                        onChange={() => setTenantForm({
                          ...tenantForm,
                          themeColor: theme.primary,
                        })}
                      />
                      <span
                        className="ad-theme-swatch"
                        style={{ backgroundColor: theme.primary }}
                        aria-hidden="true"
                      />
                      <span>{theme.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </Field>
            <ModalActions
              onCancel={() => setShowTenantModal(false)}
              saving={savingTenant}
              label={editTenantId ? 'Save Changes' : 'Create Tenant'}
            />
          </form>
        </Modal>
      )}
    </WorkspaceShell>
  );
}

function AdminTable({ loading, admins, serverPagination, onEdit, onRemove }: {
  loading: boolean;
  admins: AdminUser[];
  serverPagination: DataTableServerPagination;
  onEdit: (admin: AdminUser) => void;
  onRemove: (admin: AdminUser) => void;
}) {
  const filters: DataTableFilter<AdminUser>[] = [
    {
      id: 'emailVerified',
      label: 'Email status',
      allLabel: 'All email statuses',
      accessor: entry => entry.emailVerified ? 'verified' : 'pending',
      options: [
        { value: 'true', label: 'Verified' },
        { value: 'false', label: 'Pending verification' },
      ],
    },
  ];
  const columns: DataTableColumn<AdminUser>[] = [
    {
      id: 'name',
      header: 'Name',
      accessor: entry => entry.name,
      sortable: true,
      mobilePrimary: true,
      width: '22%',
      cell: entry => <span className="data-table-primary-text"><strong>{entry.name}</strong></span>,
    },
    {
      id: 'email',
      header: 'Email',
      accessor: entry => entry.email,
      sortable: true,
      width: '28%',
      cell: entry => entry.email,
    },
    {
      id: 'createdBy',
      header: 'Added by',
      accessor: entry => entry.createdBy || '',
      sortable: true,
      width: '22%',
      cell: entry => entry.createdBy || '—',
    },
    {
      id: 'createdAt',
      header: 'Joined',
      accessor: entry => Date.parse(entry.createdAt) || 0,
      sortable: true,
      width: '16%',
      cell: entry => <time dateTime={entry.createdAt}>{formatDate(entry.createdAt)}</time>,
    },
    {
      id: 'actions',
      header: 'Actions',
      action: true,
      align: 'end',
      searchable: false,
      width: '12%',
      cell: entry => (
        <span className="data-table-actions">
          <button
            type="button"
            className="data-table-action"
            title="Edit administrator"
            aria-label={`Edit ${entry.name}`}
            onClick={() => onEdit(entry)}
          >
            <Edit2 size={16} />
          </button>
          <button
            type="button"
            className="data-table-action data-table-action--danger"
            title="Remove administrator"
            aria-label={`Remove ${entry.name}`}
            onClick={() => onRemove(entry)}
          >
            <Trash2 size={16} />
          </button>
        </span>
      ),
    },
  ];

  return (
    <DataTable
      ariaLabel="Platform administrators"
      title="Platform Administrators"
      description="Accounts with access to the Mutex platform administration console."
      columns={columns}
      data={admins}
      getRowId={entry => entry.id}
      loading={loading}
      loadingLabel="Loading administrators…"
      searchPlaceholder="Search administrators"
      filters={filters}
      defaultSort={{ columnId: 'createdAt', direction: 'desc' }}
      serverPagination={serverPagination}
      emptyState={{
        icon: <Users size={36} />,
        title: 'No administrators found',
        description: 'Add an administrator to grant platform console access.',
      }}
    />
  );
}

function TenantDirectoryTable({
  loading,
  tenants,
  serverPagination,
  onEdit,
  onToggleTenant,
}: {
  loading: boolean;
  tenants: AdminTenantSettings[];
  serverPagination: DataTableServerPagination;
  onEdit: (tenant: AdminTenantSettings) => void;
  onToggleTenant: (tenant: AdminTenantSettings) => void;
}) {
  const filters: DataTableFilter<AdminTenantSettings>[] = [
    {
      id: 'status',
      label: 'Tenant status',
      allLabel: 'All tenant statuses',
      accessor: tenant => tenantStatusValue(tenant),
      options: [
        { value: 'active', label: 'Active' },
        { value: 'inactive', label: 'Inactive' },
        { value: 'pending', label: 'Pending activation' },
      ],
    },
  ];
  const columns: DataTableColumn<AdminTenantSettings>[] = [
    {
      id: 'companyName',
      header: 'Company',
      accessor: tenant => tenant.companyName,
      sortable: true,
      mobilePrimary: true,
      width: '24%',
      cell: tenant => (
        <span className="data-table-primary-text">
          <strong>{tenant.companyName}</strong>
          <small className="ad-tenant-id">
            {tenant.subdomain
              ? getTenantHostname(tenant.subdomain)
              : 'Subdomain not configured'}
          </small>
        </span>
      ),
    },
    {
      id: 'theme',
      header: 'Theme',
      accessor: tenant => themeName(tenant.themeColor),
      sortable: false,
      width: '14%',
      cell: tenant => (
        <span className="ad-theme-chip">
          <span
            className="ad-theme-swatch"
            style={{ backgroundColor: tenant.themeColor }}
            aria-hidden="true"
          />
          {themeName(tenant.themeColor)}
        </span>
      ),
    },
    {
      id: 'numberOfAdmins',
      header: 'Tenant admins',
      accessor: tenant => tenant.numberOfAdmins,
      sortable: true,
      width: '14%',
      cell: tenant => (
        <span className="ad-tc-count">
          <Users size={14} aria-hidden="true" />
          <strong>{tenant.numberOfAdmins}</strong>
        </span>
      ),
    },
    {
      id: 'tenantActive',
      header: 'Tenant status',
      accessor: tenant => tenantStatusLabel(tenant),
      sortable: true,
      width: '18%',
      cell: tenant => (
        <span className={`ad-status-btn ${
          tenant.tenantActive
            ? 'ad-status-btn--active'
            : 'ad-status-btn--hidden'
        }`}>
          {tenant.tenantActive && <UserCheck size={11} />}
          {tenantStatusLabel(tenant)}
        </span>
      ),
    },
    {
      id: 'updatedAt',
      header: 'Updated',
      accessor: tenant => Date.parse(tenant.updatedAt) || 0,
      sortable: true,
      width: '15%',
      cell: tenant => (
        <time dateTime={tenant.updatedAt}>
          {formatDate(tenant.updatedAt)}
        </time>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      action: true,
      align: 'end',
      searchable: false,
      width: '15%',
      cell: tenant => {
        const cannotActivate = !tenant.tenantActive
          && tenant.numberOfAdmins === 0;
        return (
          <span className="data-table-actions">
            <button
              type="button"
              className="data-table-action"
              title="Edit tenant settings"
              aria-label={`Edit ${tenant.companyName}`}
              onClick={() => onEdit(tenant)}
            >
              <Edit2 size={16} />
            </button>
            <button
              type="button"
              className={`data-table-action${
                tenant.tenantActive
                  ? ' data-table-action--danger'
                  : ''
              }`}
              title={cannotActivate
                ? 'Add a tenant administrator before activation'
                : tenant.tenantActive
                  ? 'Deactivate tenant'
                  : 'Activate tenant'}
              aria-label={`${tenant.tenantActive
                ? 'Deactivate'
                : 'Activate'} ${tenant.companyName}`}
              disabled={cannotActivate}
              onClick={() => onToggleTenant(tenant)}
            >
              {tenant.tenantActive
                ? <PowerOff size={16} />
                : <Power size={16} />}
            </button>
          </span>
        );
      },
    },
  ];

  return (
    <DataTable
      ariaLabel="Tenants"
      title="Tenants"
      description="Create each organization once, then assign one or more tenant administrators to it."
      columns={columns}
      data={tenants}
      getRowId={tenant => tenant.id}
      loading={loading}
      loadingLabel="Loading tenants…"
      searchPlaceholder="Search tenants"
      filters={filters}
      defaultSort={{ columnId: 'companyName', direction: 'asc' }}
      serverPagination={serverPagination}
      emptyState={{
        icon: <Building2 size={36} />,
        title: 'No tenants found',
        description: 'Create a tenant before adding its administrators.',
      }}
    />
  );
}

function TenantAdminTable({
  loading,
  tenants,
  serverPagination,
  onEdit,
  onRemove,
}: {
  loading: boolean;
  tenants: AdminTenant[];
  serverPagination: DataTableServerPagination;
  onEdit: (tenant: AdminTenant) => void;
  onRemove: (tenant: AdminTenant) => void;
}) {
  const filters: DataTableFilter<AdminTenant>[] = [
    {
      id: 'emailVerified',
      label: 'Email status',
      allLabel: 'All email statuses',
      accessor: tenant => tenant.emailVerified ? 'verified' : 'pending',
      options: [
        { value: 'true', label: 'Verified' },
        { value: 'false', label: 'Pending verification' },
      ],
    },
  ];
  const columns: DataTableColumn<AdminTenant>[] = [
    {
      id: 'companyName',
      header: 'Company',
      accessor: tenant => tenant.companyName,
      sortable: false,
      mobilePrimary: true,
      width: '15%',
      cell: tenant => <span className="data-table-primary-text"><strong>{tenant.companyName}</strong></span>,
    },
    {
      id: 'name',
      header: 'Tenant Admin',
      accessor: tenant => tenant.name || '',
      sortable: true,
      width: '13%',
      cell: tenant => tenant.name || '—',
    },
    {
      id: 'email',
      header: 'Email',
      accessor: tenant => tenant.email,
      sortable: true,
      width: '18%',
      cell: tenant => tenant.email,
    },
    {
      id: 'phone',
      header: 'Phone',
      accessor: tenant => tenant.phone,
      sortable: true,
      width: '12%',
      cell: tenant => tenant.phone,
    },
    {
      id: 'status',
      header: 'Tenant status',
      accessor: tenant => tenant.tenantActive
        ? 'Active'
        : tenant.activatedAt
          ? 'Inactive'
          : 'Pending activation',
      sortable: false,
      width: '12%',
      cell: tenant => (
        <span className={`ad-status-btn ${tenant.tenantActive ? 'ad-status-btn--active' : 'ad-status-btn--hidden'}`}>
          {tenant.tenantActive
            ? <><UserCheck size={11} />Active</>
            : tenant.activatedAt
              ? 'Inactive'
              : 'Pending activation'}
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Joined',
      accessor: tenant => Date.parse(tenant.createdAt) || 0,
      sortable: true,
      width: '10%',
      cell: tenant => <time dateTime={tenant.createdAt}>{formatDate(tenant.createdAt)}</time>,
    },
    {
      id: 'actions',
      header: 'Actions',
      action: true,
      align: 'end',
      searchable: false,
      width: '14%',
      cell: tenant => (
        <span className="data-table-actions">
          <button
            type="button"
            className="data-table-action"
            title="Edit tenant administrator"
            aria-label={`Edit ${tenant.companyName}`}
            onClick={() => onEdit(tenant)}
          >
            <Edit2 size={16} />
          </button>
          <button
            type="button"
            className="data-table-action data-table-action--danger"
            title={tenant.numberOfAdmins <= 1
              ? 'Remove only administrator and deactivate tenant'
              : 'Remove tenant administrator'}
            aria-label={`Remove ${tenant.name}`}
            onClick={() => onRemove(tenant)}
          >
            <Trash2 size={16} />
          </button>
        </span>
      ),
    },
  ];

  return (
    <DataTable
      ariaLabel="Tenant administrators"
      title="Tenant Administrators"
      description="Organization owners who manage their own recruiter accounts."
      columns={columns}
      data={tenants}
      getRowId={tenant => tenant.id}
      loading={loading}
      loadingLabel="Loading tenant administrators…"
      searchPlaceholder="Search companies or administrators"
      filters={filters}
      defaultSort={{ columnId: 'createdAt', direction: 'desc' }}
      serverPagination={serverPagination}
      emptyState={{
        icon: <Building2 size={36} />,
        title: 'No tenant administrators found',
        description: 'Add an administrator to one of the existing tenants.',
      }}
    />
  );
}

function TenantSearchSelect({
  tenants,
  value,
  disabled = false,
  onChange,
}: {
  tenants: AdminTenantSettings[];
  value: string;
  disabled?: boolean;
  onChange: (tenantId: string) => void;
}) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const listboxId = React.useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [optionsPage, setOptionsPage] =
    useState<PageResponse<AdminTenantSettings>>({
      ...emptyPage(20),
      items: tenants,
      totalElements: tenants.length,
      totalPages: tenants.length > 0 ? 1 : 0,
      last: true,
    });
  const [selectedTenantOverride, setSelectedTenantOverride] =
    useState<AdminTenantSettings | undefined>(
      tenants.find(tenant => tenant.id === value),
    );
  const [optionsLoading, setOptionsLoading] = useState(false);
  const selectedTenant = tenants.find(tenant => tenant.id === value)
    || (selectedTenantOverride?.id === value
      ? selectedTenantOverride
      : undefined);

  useEffect(() => {
    if (!value || selectedTenant?.id === value) return;
    let cancelled = false;
    adminService.listTenants({
      page: 0,
      size: 20,
      search: value,
      sortBy: 'companyName',
      sortDirection: 'asc',
    }).then(page => {
      if (!cancelled) {
        setSelectedTenantOverride(
          page.items.find(tenant => tenant.id === value),
        );
      }
    }).catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [selectedTenant?.id, value]);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setOptionsLoading(true);
      adminService.listTenants({
        page: 0,
        size: 20,
        search: query,
        sortBy: 'companyName',
        sortDirection: 'asc',
      }).then(page => {
        if (!cancelled) setOptionsPage(page);
      }).catch(() => {
        if (!cancelled) toast.error('Failed to load tenants');
      }).finally(() => {
        if (!cancelled) setOptionsLoading(false);
      });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, query]);

  const loadMoreTenants = async () => {
    if (optionsPage.last || optionsLoading) return;
    setOptionsLoading(true);
    try {
      const nextPage = await adminService.listTenants({
        page: optionsPage.page + 1,
        size: optionsPage.size,
        search: query,
        sortBy: 'companyName',
        sortDirection: 'asc',
      });
      setOptionsPage({
        ...nextPage,
        items: [
          ...optionsPage.items,
          ...nextPage.items.filter(next => (
            !optionsPage.items.some(current => current.id === next.id)
          )),
        ],
      });
    } catch {
      toast.error('Failed to load more tenants');
    } finally {
      setOptionsLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <div className="ad-tenant-select" ref={rootRef}>
      <button
        type="button"
        className="ad-tenant-select__trigger"
        role="combobox"
        aria-controls={listboxId}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-required="true"
        disabled={disabled}
        onClick={() => setOpen(current => !current)}
        onKeyDown={event => {
          if (event.key === 'Escape') close();
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span>
          <strong>
            {selectedTenant?.companyName || 'Select a tenant'}
          </strong>
          <small>
            {selectedTenant
              ? tenantStatusLabel(selectedTenant)
              : 'Search existing tenants by company or ID'}
          </small>
        </span>
        <ChevronDown size={17} aria-hidden="true" />
      </button>

      {open && !disabled && (
        <div className="ad-tenant-select__menu">
          <label className="ad-tenant-select__search">
            <span className="ad-visually-hidden">Search tenants</span>
            <Search size={15} aria-hidden="true" />
            <input
              autoFocus
              type="search"
              value={query}
              placeholder="Search tenants"
              onChange={event => setQuery(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Escape') close();
              }}
            />
          </label>
          <div
            className="ad-tenant-select__options"
            id={listboxId}
            role="listbox"
            aria-label="Available tenants"
          >
            {optionsPage.items.length > 0 ? (
              optionsPage.items.map(tenant => (
                <button
                  type="button"
                  role="option"
                  aria-selected={tenant.id === value}
                  className="ad-tenant-select__option"
                  key={tenant.id}
                  onClick={() => {
                    setSelectedTenantOverride(tenant);
                    onChange(tenant.id);
                    close();
                  }}
                >
                  <span>
                    <strong>{tenant.companyName}</strong>
                    <small>
                      {tenantStatusLabel(tenant)} · {tenant.id}
                    </small>
                  </span>
                  {tenant.id === value && (
                    <Check size={16} aria-hidden="true" />
                  )}
                </button>
              ))
            ) : (
              <p className="ad-tenant-select__empty">
                {optionsLoading ? 'Loading tenants…' : 'No matching tenants'}
              </p>
            )}
            {!optionsPage.last && (
              <button
                type="button"
                className="ad-tenant-select__option"
                disabled={optionsLoading}
                onClick={() => void loadMoreTenants()}
              >
                <span>
                  <strong>
                    {optionsLoading ? 'Loading…' : 'Load more tenants'}
                  </strong>
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Modal({ title, icon, onClose, children }: {
  title: string; icon: React.ReactNode; onClose: () => void; children: React.ReactNode;
}) {
  const titleId = React.useId();
  return (
    <div
      className="ad-modal-overlay"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="ad-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="ad-modal-header">
          <div className="ad-modal-title-row"><span className="ad-modal-icon">{icon}</span><h3 className="ad-modal-title" id={titleId}>{title}</h3></div>
          <button type="button" className="ad-modal-close" onClick={onClose} aria-label="Close dialog"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, icon, required = false, children }: {
  label: string;
  icon?: React.ReactNode;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="ad-modal-field">
      <label className="ad-modal-label">
        {icon}
        {label}
        {required && (
          <>
            <span className="ps-required" aria-hidden="true">*</span>
            <span className="ad-visually-hidden">required</span>
          </>
        )}
      </label>
      {children}
    </div>
  );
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

function tenantStatusValue(
  tenant: Pick<AdminTenantSettings, 'tenantActive' | 'activatedAt'>,
) {
  return tenant.tenantActive
    ? 'active'
    : tenant.activatedAt
      ? 'inactive'
      : 'pending';
}

function tenantStatusLabel(
  tenant: Pick<AdminTenantSettings, 'tenantActive' | 'activatedAt'>,
) {
  const value = tenantStatusValue(tenant);
  if (value === 'active') return 'Active';
  if (value === 'inactive') return 'Inactive';
  return 'Pending activation';
}

function themeName(themeColor?: string) {
  const normalized = normalizeTenantThemeColor(themeColor);
  return TENANT_THEME_OPTIONS.find(
    option => option.primary === normalized,
  )?.name || 'Custom';
}

function apiErrorMessage(error: unknown, fallback: string) {
  return axios.isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message || fallback
    : fallback;
}
