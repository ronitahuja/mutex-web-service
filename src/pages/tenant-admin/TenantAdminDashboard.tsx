import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getTenantLogoUrl,
  tenantAdminService,
  type Recruiter,
  type TenantAdminProfile,
} from '../../services/tenantAdminService';
import { useAuthStore } from '../../store/authStore';
import { Building2, Mail, Plus, Trash2, User, UserCheck, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { WorkspaceShell } from '../../components/Layout/WorkspaceShell';
import {
  DataTable,
  type DataTableColumn,
  type DataTableFilter,
} from '../../components/ui/DataTable';
import { getApiErrorMessage } from '../../utils/apiError';
import type { PageResponse } from '../../types';
import { useServerTable } from '../../hooks/useServerTable';
import { emptyPage } from '../../utils/pagination';
import {
  readReloadDraft,
  useReloadDraft,
} from '../../hooks/useReloadDraft';

type TenantAdminFormDraft = {
  showAddRecruiter: boolean;
  recForm: {
    name: string;
    companyEmail: string;
  };
};

export default function TenantAdminDashboard() {
  const navigate = useNavigate();
  const { user, logout, updateUser } = useAuthStore();
  const recruiterDraftKey = `mutex:tenant-admin-recruiter-form:${
    user?.id || 'anonymous'
  }`;
  const [initialRecruiterDraft] = useState(() => readReloadDraft<TenantAdminFormDraft>(
    recruiterDraftKey,
    {
      showAddRecruiter: false,
      recForm: { name: '', companyEmail: '' },
    },
  ));
  
  const [profile, setProfile] = useState<TenantAdminProfile | null>(null);
  const [recruitersPage, setRecruitersPage] = useState<PageResponse<Recruiter>>(
    emptyPage(),
  );
  const [loading, setLoading] = useState(true);
  
  const [showAddRecruiter, setShowAddRecruiter] = useState(
    initialRecruiterDraft.showAddRecruiter,
  );
  const [recForm, setRecForm] = useState(
    initialRecruiterDraft.recForm,
  );
  const [savingRec, setSavingRec] = useState(false);
  useReloadDraft<TenantAdminFormDraft>(recruiterDraftKey, {
    showAddRecruiter,
    recForm,
  });
  const addRecruiterTitleId = React.useId();
  const recruiterTable = useServerTable({
    initialSortBy: 'createdAt',
    initialSortDirection: 'desc',
  });

  const fetchRecruiters = useCallback(async () => {
    const nextPage = await tenantAdminService.listRecruiters(
      recruiterTable.request,
    );
    setRecruitersPage(nextPage);
    recruiterTable.controls.setPageWithinTotal(nextPage.totalPages);
    return nextPage;
  }, [recruiterTable.controls, recruiterTable.request]);

  useEffect(() => {
    let cancelled = false;
    tenantAdminService.getProfile()
      .then((nextProfile) => {
        if (cancelled) return;
        setProfile(nextProfile);
      })
      .catch(() => {
        if (!cancelled) toast.error('Failed to load dashboard data');
      })
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      fetchRecruiters()
        .catch(() => {
          if (!cancelled) toast.error('Failed to load recruiter accounts');
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [fetchRecruiters]);

  const recruiters = recruitersPage.items;

  const handleAddRecruiter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recForm.name.trim() || !recForm.companyEmail.trim()) {
      toast.error('Fill all required fields'); return;
    }
    setSavingRec(true);
    try {
      await tenantAdminService.createRecruiter(recForm);
      toast.success('Recruiter invitation sent');
      setRecForm({ name: '', companyEmail: '' });
      setShowAddRecruiter(false);
      try {
        recruiterTable.controls.resetToFirstPage();
        await fetchRecruiters();
      } catch {
        toast.error('Invitation sent, but the account list could not be refreshed.');
      }
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to invite recruiter'));
    } finally {
      setSavingRec(false);
    }
  };

  const handleDeleteRecruiter = async (id: string, email: string) => {
    if (!confirm(`Remove recruiter ${email}?`)) return;
    try {
      await tenantAdminService.deleteRecruiter(id);
      const remainingTotal = Math.max(0, recruitersPage.totalElements - 1);
      recruiterTable.controls.setPageWithinTotal(
        Math.ceil(remainingTotal / recruiterTable.request.size),
      );
      await fetchRecruiters();
      toast.success('Recruiter removed');
    } catch {
      toast.error('Failed to remove recruiter');
    }
  };

  if (loading) {
    return <div className="ad-page"><div className="ad-loading">Loading dashboard...</div></div>;
  }

  const tenantAdminName = profile?.name?.trim() || 'Organization admin';

  const recruiterFilters: DataTableFilter<Recruiter>[] = [
    {
      id: 'emailVerified',
      label: 'Email status',
      allLabel: 'All email statuses',
      accessor: recruiter => recruiter.emailVerified ? 'active' : 'pending',
      options: [
        { value: 'true', label: 'Active' },
        { value: 'false', label: 'Pending activation' },
      ],
    },
  ];
  const recruiterColumns: DataTableColumn<Recruiter>[] = [
    {
      id: 'name',
      header: 'Name',
      accessor: recruiter => recruiter.name,
      sortable: true,
      mobilePrimary: true,
      width: '19%',
      cell: recruiter => (
        <span className="data-table-cell-inline data-table-primary-text">
          <User size={15} />
          <strong>{recruiter.name}</strong>
        </span>
      ),
    },
    {
      id: 'companyEmail',
      header: 'Email',
      accessor: recruiter => recruiter.companyEmail,
      sortable: true,
      width: '25%',
      cell: recruiter => (
        <span className="data-table-cell-inline">
          <Mail size={15} />
          <span>{recruiter.companyEmail}</span>
        </span>
      ),
    },
    {
      id: 'addedByName',
      header: 'Added by',
      accessor: recruiter => recruiter.addedByName || 'Unknown organization admin',
      searchable: false,
      width: '18%',
      cell: recruiter => (
        <span className="data-table-cell-inline">
          <UserCheck size={15} />
          <span>{recruiter.addedByName || 'Unknown organization admin'}</span>
        </span>
      ),
    },
    {
      id: 'emailVerified',
      header: 'Email status',
      accessor: recruiter => recruiter.emailVerified ? 'Active' : 'Pending activation',
      sortable: true,
      width: '16%',
      cell: recruiter => (
        <span className={`ad-status-btn ${recruiter.emailVerified ? 'ad-status-btn--active' : 'ad-status-btn--hidden'}`}>
          {recruiter.emailVerified ? <><UserCheck size={11} />Active</> : 'Pending activation'}
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Added',
      accessor: recruiter => recruiter.createdAt ? Date.parse(recruiter.createdAt) || 0 : 0,
      sortable: true,
      width: '12%',
      cell: recruiter => recruiter.createdAt
        ? <time dateTime={recruiter.createdAt}>{new Date(recruiter.createdAt).toLocaleDateString()}</time>
        : '—',
    },
    {
      id: 'actions',
      header: 'Actions',
      action: true,
      align: 'end',
      searchable: false,
      width: '10%',
      cell: recruiter => (
        <span className="data-table-actions">
          <button
            type="button"
            className="data-table-action data-table-action--danger"
            title="Remove recruiter"
            aria-label={`Remove ${recruiter.name}`}
            onClick={() => handleDeleteRecruiter(recruiter.id, recruiter.companyEmail)}
          >
            <Trash2 size={16} />
          </button>
        </span>
      ),
    },
  ];

  return (
    <WorkspaceShell
      eyebrow="Organization workspace"
      title="Recruiter accounts"
      userName={tenantAdminName}
      userDetail={profile?.email}
      initials={tenantAdminName.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase()}
      showTopbarUserName
      onBrandClick={() => navigate('/tenant-admin')}
      onLogout={() => { logout(); navigate('/login?role=tenant-admin', { replace: true }); }}
      profileLabel="Organization administrator"
      brandName={profile?.companyName?.trim() || 'Organization'}
      brandLogoUrl={getTenantLogoUrl(
        profile?.companyLogoKey,
        profile?.updatedAt,
      )}
      themeColor={profile?.themeColor}
      onUpdateProfile={async (name) => {
        const updated = await tenantAdminService.updateProfile(name);
        setProfile(updated);
        updateUser({ name });
        toast.success('Profile updated');
      }}
      organizationSettings={profile ? {
        tenantAdminName: profile.name,
        tenantAdminEmail: profile.email,
        tenantAdminPhone: profile.phone,
        companyName: profile.companyName,
        logoUrl: getTenantLogoUrl(
          profile.companyLogoKey,
          profile.updatedAt,
        ),
        themeColor: profile.themeColor || '#EA580C',
        onSave: async branding => {
          const updated = await tenantAdminService.updateBranding(
            branding,
          );
          setProfile(updated);
          updateUser({
            companyName: updated.companyName,
            companyLogoKey: updated.companyLogoKey,
            themeColor: updated.themeColor,
          });
          toast.success('Organization branding updated');
        },
      } : undefined}
      organizationNavigationLabel="Organization settings"
      navigation={[
        {
          label: 'Manage',
          items: [
            { id: 'recruiters', label: 'Recruiters', icon: Building2, active: true, badge: recruitersPage.totalElements, onClick: () => navigate('/tenant-admin') },
          ],
        },
      ]}
      topbarActions={(
        <button className="ad-create-btn" onClick={() => setShowAddRecruiter(true)}>
          <Plus size={15} /> <span className="mw-action-label">Add Recruiter</span>
        </button>
      )}
    >
      <div className="ad-body">
        <DataTable
          ariaLabel="Recruiter accounts"
          title="Recruiter Accounts"
          description="Manage recruiters for your organization."
          columns={recruiterColumns}
          data={recruiters}
          getRowId={recruiter => recruiter.id}
          searchPlaceholder="Search recruiters"
          filters={recruiterFilters}
          defaultSort={{ columnId: 'createdAt', direction: 'desc' }}
          initialPageSize={recruiterTable.request.size}
          serverPagination={recruiterTable.controls.forPage(
            recruitersPage.totalElements,
            recruitersPage.totalPages,
          )}
          emptyState={{
            icon: <Building2 size={36} />,
            title: 'No recruiters yet',
            description: 'Add a recruiter account to begin creating interview challenges.',
            action: (
              <button className="ad-create-btn" onClick={() => setShowAddRecruiter(true)}>
                <Plus size={15} /> Add first recruiter
              </button>
            ),
          }}
        />
      </div>

      {showAddRecruiter && (
        <div
          className="ad-modal-overlay"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setShowAddRecruiter(false);
          }}
        >
          <div className="ad-modal" role="dialog" aria-modal="true" aria-labelledby={addRecruiterTitleId}>
            <div className="ad-modal-header">
              <div className="ad-modal-title-row">
                <Building2 size={20} className="ad-modal-icon"/>
                <h3 className="ad-modal-title" id={addRecruiterTitleId}>Add Recruiter</h3>
              </div>
              <button type="button" className="ad-modal-close" onClick={()=>setShowAddRecruiter(false)} aria-label="Close dialog"><X size={18}/></button>
            </div>
            <form onSubmit={handleAddRecruiter} className="ad-modal-body">
              <div className="ad-modal-field">
                <label className="ad-modal-label"><User size={13}/> Full Name <span className="ps-required">*</span></label>
                <input className="ad-modal-input" placeholder="John Smith" value={recForm.name} required maxLength={120} autoComplete="name" onChange={e=>setRecForm({...recForm,name:e.target.value})}/>
              </div>
              <div className="ad-modal-field">
                <label className="ad-modal-label"><Mail size={13}/> Email <span className="ps-required">*</span></label>
                <input className="ad-modal-input" type="email" placeholder="john@company.com" value={recForm.companyEmail} required maxLength={254} autoComplete="email" onChange={e=>setRecForm({...recForm,companyEmail:e.target.value})}/>
              </div>
              <p className="ad-modal-note">
                The recruiter will receive a secure email link and choose
                their own password before signing in.
              </p>
              <div className="ad-modal-footer">
                <button type="button" className="ad-modal-cancel" onClick={()=>setShowAddRecruiter(false)}>Cancel</button>
                <button type="submit" className="ad-modal-save" disabled={savingRec}>{savingRec?'Sending…':'Send invitation'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
