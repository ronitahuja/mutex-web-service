import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpenCheck,
  Code2,
  Plus,
  Search,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { WorkspaceShell } from '../../components/Layout/WorkspaceShell';
import { authService } from '../../services/authService';
import { recruiterService } from '../../services/recruiterService';
import { useAuthStore } from '../../store/authStore';
import {
  EMPTY_RECRUITER_RESOURCE_LIBRARY,
  useRecruiterResourcesStore,
  type RecruiterResource,
  type RecruiterResourceType,
} from '../../store/recruiterResourcesStore';

interface ResourceLibraryProps {
  type: RecruiterResourceType;
}

const resourceCopy = {
  skill: {
    eyebrow: 'Recruiter library',
    title: 'Manage Skills',
    singular: 'skill',
    plural: 'skills',
    description: 'Create reusable skill entries once and make them available in every project.',
    helper: 'Skill ZIP files remain configured securely inside a saved project’s AI Settings.',
    icon: BookOpenCheck,
  },
  mcpTool: {
    eyebrow: 'Recruiter library',
    title: 'Manage MCP Tools',
    singular: 'MCP tool',
    plural: 'MCP tools',
    description: 'Keep a reusable catalog of approved MCP tools for your recruiting projects.',
    helper: 'MCP connection JSON and credentials remain in project AI Settings and are never stored in this catalog.',
    icon: Wrench,
  },
} as const;

export function ResourceLibrary({ type }: ResourceLibraryProps) {
  const navigate = useNavigate();
  const { user, logout, updateUser } = useAuthStore();
  const recruiterId = user?.role === 'RECRUITER' ? user.id : '';
  const library = useRecruiterResourcesStore(
    (state) => state.libraries[recruiterId] ?? EMPTY_RECRUITER_RESOURCE_LIBRARY,
  );
  const addResource = useRecruiterResourcesStore((state) => state.addResource);
  const removeResource = useRecruiterResourcesStore((state) => state.removeResource);
  const [projectCount, setProjectCount] = useState<number | undefined>();
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [deleteTarget, setDeleteTarget] = useState<RecruiterResource | null>(null);
  const copy = resourceCopy[type];
  const ResourceIcon = copy.icon;
  const resources = type === 'skill' ? library.skills : library.mcpTools;

  useEffect(() => {
    recruiterService.getMyProjects()
      .then((projects) => setProjectCount(projects.length))
      .catch(() => setProjectCount(undefined));
  }, []);

  useEffect(() => {
    if (!deleteTarget) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDeleteTarget(null);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [deleteTarget]);

  const visibleResources = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return resources;
    return resources.filter((resource) =>
      resource.name.toLowerCase().includes(normalizedQuery)
      || resource.description.toLowerCase().includes(normalizedQuery),
    );
  }, [query, resources]);

  const usageByResource = useMemo(() => {
    const assignmentKey = type === 'skill' ? 'skillIds' : 'mcpToolIds';
    return Object.fromEntries(resources.map((resource) => [
      resource.id,
      Object.values(library.assignments)
        .filter((assignment) => assignment[assignmentKey].includes(resource.id))
        .length,
    ]));
  }, [library.assignments, resources, type]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = form.name.trim();
    const description = form.description.trim();
    if (!recruiterId || !name || !description) return;
    if (resources.some((resource) => resource.name.toLowerCase() === name.toLowerCase())) {
      toast.error(`A ${copy.singular} with this name already exists`);
      return;
    }
    addResource(recruiterId, type, { name, description });
    setForm({ name: '', description: '' });
    setShowForm(false);
    toast.success(`${copy.singular[0].toUpperCase()}${copy.singular.slice(1)} added to your library`);
  };

  const confirmRemoval = () => {
    if (!deleteTarget) return;
    removeResource(recruiterId, type, deleteTarget.id);
    toast.success(`${deleteTarget.name} removed`);
    setDeleteTarget(null);
  };

  const userName = user?.name || 'Recruiter';
  const userEmail = user && 'companyEmail' in user ? user.companyEmail : '';
  const initials = userName.split(' ').map((name) => name[0]).join('').toUpperCase().slice(0, 2) || 'R';

  return (
    <WorkspaceShell
      eyebrow={copy.eyebrow}
      title={copy.title}
      userName={userName}
      userDetail={userEmail}
      initials={initials}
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
            {
              id: 'projects',
              label: 'Projects',
              icon: Code2,
              badge: projectCount,
              onClick: () => navigate('/recruiter'),
            },
            {
              id: 'skills',
              label: 'Manage Skills',
              icon: BookOpenCheck,
              active: type === 'skill',
              onClick: () => navigate('/recruiter/skills'),
            },
            {
              id: 'mcp-tools',
              label: 'Manage MCP Tools',
              icon: Wrench,
              active: type === 'mcpTool',
              onClick: () => navigate('/recruiter/mcp-tools'),
            },
          ],
        },
      ]}
      topbarActions={(
        <button className="rd-create-btn" type="button" onClick={() => setShowForm((current) => !current)}>
          {showForm ? <X size={16} /> : <Plus size={16} />}
          {showForm ? 'Cancel' : `Add ${copy.singular}`}
        </button>
      )}
    >
      <main className="rr-main">
        <div className="rr-heading">
          <div>
            <span className="rr-kicker"><ResourceIcon size={14} /> Shared recruiter catalog</span>
            <h1>{copy.title}</h1>
            <p>{copy.description}</p>
          </div>
          <span className="rr-count">{resources.length} {resources.length === 1 ? copy.singular : copy.plural}</span>
        </div>

        <div className="rr-guidance">
          <ResourceIcon size={19} />
          <div>
            <strong>Available to all projects, selected per project</strong>
            <p>{copy.helper}</p>
          </div>
        </div>

        {showForm && (
          <form className="rr-form" onSubmit={submit}>
            <div className="rr-form-heading">
              <div>
                <h2>Add {copy.singular}</h2>
                <p>This entry becomes available in every project’s Resources tab.</p>
              </div>
            </div>
            <div className="rr-form-grid">
              <label>
                <span>Name</span>
                <input
                  autoFocus
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder={type === 'skill' ? 'e.g. Spring Boot review' : 'e.g. GitHub issue search'}
                  maxLength={100}
                />
              </label>
              <label className="rr-description-field">
                <span>Description</span>
                <textarea
                  value={form.description}
                  onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                  placeholder="Explain when this resource should be enabled."
                  maxLength={500}
                  rows={3}
                />
              </label>
            </div>
            <div className="rr-form-actions">
              <button type="button" className="rr-secondary-btn" onClick={() => setShowForm(false)}>Cancel</button>
              <button
                type="submit"
                className="rd-create-btn"
                disabled={!form.name.trim() || !form.description.trim()}
              >
                <Plus size={15} /> Add to library
              </button>
            </div>
          </form>
        )}

        <section className="rr-library">
          <div className="rr-toolbar">
            <div>
              <h2>Your {copy.plural}</h2>
              <p>Reusable entries stay here until you remove them.</p>
            </div>
            <label className="rr-search">
              <Search size={16} />
              <span className="sr-only">Search {copy.plural}</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Search ${copy.plural}…`}
              />
            </label>
          </div>

          {visibleResources.length > 0 ? (
            <div className="rr-grid">
              {visibleResources.map((resource) => {
                const usageCount = usageByResource[resource.id] ?? 0;
                return (
                  <article className="rr-card" key={resource.id}>
                    <div className="rr-card-head">
                      <span className="rr-icon"><ResourceIcon size={18} /></span>
                      <button
                        type="button"
                        className="rr-remove"
                        aria-label={`Remove ${resource.name}`}
                        title={`Remove ${resource.name}`}
                        onClick={() => setDeleteTarget(resource)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <h3>{resource.name}</h3>
                    <p>{resource.description}</p>
                    <span className="rr-usage">
                      <Code2 size={13} />
                      {usageCount > 0
                        ? `Selected in ${usageCount} project${usageCount === 1 ? '' : 's'}`
                        : 'Not selected in a project yet'}
                    </span>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rr-empty">
              <span><ResourceIcon size={24} /></span>
              <h3>{query ? `No matching ${copy.plural}` : `No ${copy.plural} yet`}</h3>
              <p>{query ? 'Try another search.' : `Add your first ${copy.singular} to make it available to every project.`}</p>
            </div>
          )}
        </section>
      </main>

      {deleteTarget && (
        <div
          className="rr-confirm-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDeleteTarget(null);
          }}
        >
          <section
            className="rr-confirm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rr-confirm-title"
          >
            <span className="rr-confirm-icon"><Trash2 size={20} /></span>
            <div className="rr-confirm-copy">
              <h2 id="rr-confirm-title">Remove {copy.singular}?</h2>
              <p>
                <strong>{deleteTarget.name}</strong> will be removed from your recruiter library.
                {(usageByResource[deleteTarget.id] ?? 0) > 0 && (
                  <>
                    {' '}It will also be cleared from{' '}
                    {usageByResource[deleteTarget.id]} project
                    {usageByResource[deleteTarget.id] === 1 ? '' : 's'}.
                  </>
                )}
              </p>
            </div>
            <div className="rr-confirm-actions">
              <button
                type="button"
                className="rr-secondary-btn"
                autoFocus
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button type="button" className="rr-danger-btn" onClick={confirmRemoval}>
                <Trash2 size={15} /> Remove
              </button>
            </div>
          </section>
        </div>
      )}
    </WorkspaceShell>
  );
}
