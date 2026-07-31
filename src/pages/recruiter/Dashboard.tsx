import {
  useCallback,
  useEffect,
  useId,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { recruiterService } from '../../services/recruiterService';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import type {
  PageResponse,
  Project,
} from '../../types';
import {
  Plus, Settings, Code2, FlaskConical, BookOpenCheck, Wrench,
  Trash2, AlertTriangle, LoaderCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import { WorkspaceShell } from '../../components/Layout/WorkspaceShell';
import {
  DataTable,
  type DataTableColumn,
  type DataTableFilter,
} from '../../components/ui/DataTable';
import { getApiErrorMessage } from '../../utils/apiError';
import { useRecruiterBranding } from '../../hooks/useRecruiterBranding';
import { useServerTable } from '../../hooks/useServerTable';
import { emptyPage } from '../../utils/pagination';

const STATUS_COLORS: Record<string, string> = {
  ACTIVE:   'rd-badge--active',
  DRAFT:    'rd-badge--draft',
  ARCHIVED: 'rd-badge--archived',
};

function migrateLegacyNewChallengeDraft(
  recruiterId: string,
  projectId: string,
) {
  if (!recruiterId) return;
  const legacyKey =
    `mutex:recruiter-challenge-draft:${recruiterId}:new`;
  const projectKey =
    `mutex:recruiter-challenge-draft:${recruiterId}:${projectId}`;

  try {
    const legacyDraft = window.localStorage.getItem(legacyKey);
    if (legacyDraft) {
      const parsed = JSON.parse(legacyDraft) as unknown;
      if (parsed && typeof parsed === 'object') {
        window.localStorage.setItem(
          projectKey,
          JSON.stringify({
            ...parsed,
            savedAt: new Date().toISOString(),
          }),
        );
        window.localStorage.removeItem(legacyKey);
      }
    }

    const legacyInputs = window.localStorage.getItem(
      `${legacyKey}:inputs`,
    );
    if (legacyInputs) {
      window.localStorage.setItem(
        `${projectKey}:inputs`,
        legacyInputs,
      );
      window.localStorage.removeItem(`${legacyKey}:inputs`);
    }
  } catch {
    // A malformed/unavailable legacy draft must not block server creation.
  }
}

export default function RecruiterDashboard() {
  const [projectsPage, setProjectsPage] = useState<PageResponse<Project>>(
    emptyPage(),
  );
  const [loading, setLoading]   = useState(true);
  const [creatingDraft, setCreatingDraft] = useState(false);
  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const deleteDialogTitleId = useId();
  const navigate  = useNavigate();
  const { user, logout, updateUser } = useAuthStore();
  const {
    branding,
    logoUrl,
  } = useRecruiterBranding();
  const projectTable = useServerTable({
    initialSortBy: 'createdAt',
    initialSortDirection: 'desc',
  });

  const loadProjects = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    recruiterService.getMyProjects(projectTable.request)
      .then((data) => {
        if (!cancelled) {
          setProjectsPage(data);
          projectTable.controls.setPageWithinTotal(data.totalPages);
        }
      })
      .catch(() => {
        if (!cancelled) setProjectsPage(emptyPage(projectTable.request.size));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    projectTable.controls,
    projectTable.request,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadProjects();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadProjects]);

  const projects = projectsPage.items;

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await recruiterService.deleteProject(deleteTarget.id);
      const remainingTotal = Math.max(0, projectsPage.totalElements - 1);
      projectTable.controls.setPageWithinTotal(
        Math.ceil(remainingTotal / projectTable.request.size),
      );
      loadProjects();
      toast.success(`"${deleteTarget.name}" and all related data deleted`);
      setDeleteTarget(null);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to delete challenge'));
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateChallenge = async () => {
    if (creatingDraft) return;
    setCreatingDraft(true);
    try {
      const draft = await recruiterService.createDraft();
      migrateLegacyNewChallengeDraft(
        user?.role === 'RECRUITER' ? user.id : '',
        draft.id,
      );
      navigate(`/recruiter/projects/${draft.id}/settings`);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(
        error,
        'The challenge draft could not be created. Please try again.',
      ));
      loadProjects();
    } finally {
      setCreatingDraft(false);
    }
  };

  const userName = user?.name || 'Recruiter';
  const userEmail = user ? ('companyEmail' in user ? user.companyEmail : user.email) : '';
  const initials = userName.split(' ').map((name) => name[0]).join('').toUpperCase().slice(0, 2) || 'R';
  const projectFilters: DataTableFilter<Project>[] = [
    {
      id: 'status',
      label: 'Challenge status',
      allLabel: 'All challenge statuses',
      accessor: project => project.status,
      options: [
        { value: 'ACTIVE', label: 'Active' },
        { value: 'DRAFT', label: 'Draft' },
        { value: 'ARCHIVED', label: 'Archived' },
      ],
    },
    {
      id: 'difficulty',
      label: 'Difficulty',
      allLabel: 'All difficulties',
      accessor: project => project.difficulty,
      options: [
        { value: 'EASY', label: 'Easy' },
        { value: 'MEDIUM', label: 'Medium' },
        { value: 'HARD', label: 'Hard' },
      ],
    },
    {
      id: 'category',
      label: 'Category',
      allLabel: 'All categories',
      accessor: project => project.category,
      options: [
        { value: 'frontend', label: 'Frontend' },
        { value: 'backend', label: 'Backend' },
        { value: 'fullstack', label: 'Full stack' },
      ],
    },
  ];
  const projectColumns: DataTableColumn<Project>[] = [
    {
      id: 'name',
      header: 'Challenge',
      accessor: project => `${project.name} ${project.description || ''}`,
      sortable: true,
      mobilePrimary: true,
      width: '36%',
      cell: project => (
        <span className="data-table-primary-text">
          <strong>{project.name}</strong>
          <small>{project.description || 'No description provided'}</small>
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Challenge status',
      accessor: project => project.status,
      sortable: true,
      width: '14%',
      cell: project => (
        <span className={`rd-badge ${STATUS_COLORS[project.status] || ''}`}>
          {project.status}
        </span>
      ),
    },
    {
      id: 'testCases',
      header: 'Test cases',
      accessor: project => Object.keys(project.testCases || {}).length,
      sortable: false,
      width: '17%',
      cell: project => (
        <span className="rd-tc-count">
          <FlaskConical size={14} />
          {Object.keys(project.testCases || {}).length} tests
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Created',
      accessor: project => Date.parse(project.createdAt) || 0,
      sortable: true,
      width: '18%',
      cell: project => (
        <time className="rd-td-date" dateTime={project.createdAt}>
          {new Date(project.createdAt).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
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
      cell: project => (
        <span className="data-table-actions">
          <button
            type="button"
            className="data-table-action"
            title="Challenge settings"
            aria-label={`Open settings for ${project.name}`}
            onClick={() => navigate(`/recruiter/projects/${project.id}/settings`)}
          >
            <Settings size={17} />
          </button>
          <button
            type="button"
            className="data-table-action data-table-action--danger"
            title="Delete challenge"
            aria-label={`Delete ${project.name}`}
            onClick={() => setDeleteTarget({ id: project.id, name: project.name })}
          >
            <Trash2 size={17} />
          </button>
        </span>
      ),
    },
  ];

  return (
    <WorkspaceShell
      eyebrow="Recruiter workspace"
      title="Challenges"
      userName={userName}
      userDetail={userEmail}
      initials={initials}
      brandName={branding.companyName}
      brandLogoUrl={logoUrl}
      themeColor={branding.themeColor}
      onBrandClick={() => navigate('/recruiter')}
      onLogout={() => { logout(); navigate('/login?role=recruiter', { replace: true }); }}
      profileLabel="Recruiter account"
      onUpdateProfile={async (name) => {
        const updated = await authService.updateProfile(name);
        updateUser(updated);
        toast.success('Profile updated');
      }}
      navigation={[
        {
          label: 'Workspace',
          items: [
            { id: 'projects', label: 'Challenges', icon: Code2, active: true, badge: projectsPage.totalElements, onClick: () => navigate('/recruiter') },
          ],
        },
        {
          label: 'AI Resources',
          items: [
            { id: 'skills', label: 'Skills', icon: BookOpenCheck, onClick: () => navigate('/recruiter/skills') },
            { id: 'mcp-tools', label: 'Tools', icon: Wrench, onClick: () => navigate('/recruiter/mcp-tools') },
          ],
        },
      ]}
      showNotifications
      topbarActions={(
        <button
          className="rd-create-btn"
          onClick={handleCreateChallenge}
          disabled={creatingDraft}
          aria-busy={creatingDraft}
        >
          {creatingDraft
            ? <LoaderCircle className="ps-spin" size={16} />
            : <Plus size={16} />}
          <span className="mw-action-label">
            {creatingDraft ? 'Creating Draft…' : 'New Challenge'}
          </span>
        </button>
      )}
    >
        <main className="rd-main">
          {/* Header row */}
          <div className="rd-main-header">
            <div>
              <h1 className="rd-main-title">Challenges</h1>
              <p className="rd-main-sub">Create and manage coding assessments for candidates.</p>
            </div>
          </div>

          {/* Stats bar */}
          <div className="rd-stats-row">
            {[
              { label: 'Total Challenges', value: projectsPage.totalElements },
              { label: 'Active on this page', value: projects.filter(p => p.status === 'ACTIVE').length },
              { label: 'Test cases on this page', value: projects.reduce((s, p) => s + Object.keys(p.testCases || {}).length, 0) },
            ].map(s => (
              <div key={s.label} className="rd-stat-card">
                <div className="rd-stat-value">{s.value}</div>
                <div className="rd-stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          <DataTable
            ariaLabel="Recruiter challenges"
            columns={projectColumns}
            data={projects}
            getRowId={project => project.id}
            getRowLabel={project => `Open ${project.name}`}
            onRowClick={project => navigate(`/recruiter/projects/${project.id}/settings`)}
            loading={loading}
            loadingLabel="Loading challenges…"
            searchPlaceholder="Search challenges"
            filters={projectFilters}
            defaultSort={{ columnId: 'createdAt', direction: 'desc' }}
            initialPageSize={projectTable.request.size}
            serverPagination={projectTable.controls.forPage(
              projectsPage.totalElements,
              projectsPage.totalPages,
            )}
            emptyState={{
              icon: <Plus size={32} />,
              title: 'No challenges yet',
              description: 'Create a coding challenge to invite your first candidate.',
              action: (
                <button
                  className="rd-create-btn"
                  onClick={handleCreateChallenge}
                  disabled={creatingDraft}
                  aria-busy={creatingDraft}
                >
                  {creatingDraft
                    ? <LoaderCircle className="ps-spin" size={16} />
                    : <Plus size={16} />}
                  {creatingDraft
                    ? 'Creating Draft…'
                    : 'Create your first challenge'}
                </button>
              ),
            }}
          />
        </main>

      {/* ── Delete Confirmation Modal ── */}
      {deleteTarget && (
        <div
          className="confirm-dialog-backdrop"
          onMouseDown={event => {
            if (event.target === event.currentTarget && !deleting) setDeleteTarget(null);
          }}
        >
          <section
            className="confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={deleteDialogTitleId}
          >
            <div className="confirm-dialog__heading">
              <div className="confirm-dialog__icon">
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3 id={deleteDialogTitleId}>Delete challenge?</h3>
                <p>This action cannot be undone</p>
              </div>
            </div>
            <p className="confirm-dialog__copy">
              You are about to permanently delete <strong>"{deleteTarget.name}"</strong>.
              All <strong>candidate invitation links</strong>, <strong>access records</strong>,
              and <strong>screen recordings</strong> will also be deleted.
            </p>
            <div className="confirm-dialog__actions">
              <button
                type="button"
                className="confirm-dialog__cancel"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="confirm-dialog__danger"
                onClick={handleDeleteConfirm}
                disabled={deleting}
              >
                {deleting ? 'Deleting…' : 'Delete Challenge'}
              </button>
            </div>
          </section>
        </div>
      )}
    </WorkspaceShell>
  );
}
