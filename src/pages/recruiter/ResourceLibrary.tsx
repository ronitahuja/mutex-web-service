import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpenCheck,
  CheckCircle2,
  Code2,
  FileArchive,
  FileText,
  Pencil,
  Plus,
  Search,
  Server,
  Trash2,
  UploadCloud,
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
import { normalizeSkillSlug, parseSkillArchive } from '../../utils/skillArchive';
import { useRecruiterBranding } from '../../hooks/useRecruiterBranding';
import { McpToolEditor } from './McpToolEditor';
import {
  readReloadDraft,
  useReloadDraft,
} from '../../hooks/useReloadDraft';
import { getApiErrorMessage } from '../../utils/apiError';
import { mcpRegistryToResources } from '../../utils/mcpServers';

interface ResourceLibraryProps {
  type: RecruiterResourceType;
}

interface ResourceFormState {
  name: string;
  description: string;
  slug: string;
  instructions: string;
  files: string[];
  sourceZipName: string;
}

interface ResourceLibraryDraft {
  query: string;
  showForm: boolean;
  form: ResourceFormState;
  editingResourceId: string | null;
  nameFollowsSlug: boolean;
}

const EMPTY_RESOURCE_FORM: ResourceFormState = {
  name: '',
  description: '',
  slug: '',
  instructions: '',
  files: [],
  sourceZipName: '',
};

const resourceCopy = {
  skill: {
    eyebrow: 'Recruiter library',
    title: 'Skills',
    singular: 'skill',
    plural: 'skills',
    description: 'Create and organize reusable skill packages for your AI configurations.',
    helper: 'Open a challenge’s AI Settings to attach its skills package to an AI model.',
    icon: BookOpenCheck,
  },
  mcpTool: {
    eyebrow: 'Recruiter library',
    title: 'Tools',
    singular: 'tool',
    plural: 'tools',
    description: 'Connect MCP servers and catalog the tools returned by live discovery.',
    helper: 'Open a challenge’s AI Settings to choose a registered server and enable its tools for an Action Model.',
    icon: Wrench,
  },
} as const;

export function ResourceLibrary({ type }: ResourceLibraryProps) {
  const navigate = useNavigate();
  const { user, logout, updateUser } = useAuthStore();
  const {
    branding,
    logoUrl,
  } = useRecruiterBranding();
  const recruiterId = user?.role === 'RECRUITER' ? user.id : '';
  const library = useRecruiterResourcesStore(
    (state) => state.libraries[recruiterId] ?? EMPTY_RECRUITER_RESOURCE_LIBRARY,
  );
  const addResource = useRecruiterResourcesStore((state) => state.addResource);
  const updateResource = useRecruiterResourcesStore((state) => state.updateResource);
  const removeResource = useRecruiterResourcesStore((state) => state.removeResource);
  const resourceDraftKey = `mutex:recruiter-resource-form:${
    recruiterId || 'anonymous'
  }:${type}`;
  const [initialResourceDraft] = useState(() => readReloadDraft<ResourceLibraryDraft>(
    resourceDraftKey,
    {
      query: '',
      showForm: false,
      form: EMPTY_RESOURCE_FORM,
      editingResourceId: null,
      nameFollowsSlug: true,
    },
  ));
  const [projectCount, setProjectCount] = useState<number | undefined>();
  const [query, setQuery] = useState(initialResourceDraft.query);
  const [showForm, setShowForm] = useState(initialResourceDraft.showForm);
  const [form, setForm] = useState<ResourceFormState>(
    initialResourceDraft.form,
  );
  const [editingResourceId, setEditingResourceId] = useState<string | null>(
    initialResourceDraft.editingResourceId,
  );
  const [nameFollowsSlug, setNameFollowsSlug] = useState(
    initialResourceDraft.nameFollowsSlug,
  );
  const [readingZip, setReadingZip] = useState(false);
  const [zipError, setZipError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<RecruiterResource | null>(null);
  const [registeredMcpResources, setRegisteredMcpResources] = useState<
    RecruiterResource[]
  >([]);
  const copy = resourceCopy[type];
  const ResourceIcon = copy.icon;
  const resources = type === 'skill'
    ? library.skills
    : registeredMcpResources;
  const refreshMcpResources = useCallback(async () => {
    const servers = await recruiterService.getMcpServers();
    setRegisteredMcpResources(mcpRegistryToResources(servers));
  }, []);
  const persistedResourceDraft = useMemo<ResourceLibraryDraft>(() => ({
    query,
    showForm,
    form,
    editingResourceId,
    nameFollowsSlug,
  }), [
    editingResourceId,
    form,
    nameFollowsSlug,
    query,
    showForm,
  ]);
  useReloadDraft(resourceDraftKey, persistedResourceDraft);

  useEffect(() => {
    recruiterService.getMyProjects({
      page: 0,
      size: 1,
      sortBy: 'createdAt',
      sortDirection: 'desc',
    })
      .then((projects) => setProjectCount(projects.totalElements))
      .catch(() => setProjectCount(undefined));
  }, []);

  useEffect(() => {
    if (type !== 'mcpTool') return;
    void (async () => {
      try {
        const servers = await recruiterService.getMcpServers();
        setRegisteredMcpResources(mcpRegistryToResources(servers));
      } catch {
        toast.error('Registered MCP servers could not be loaded');
      }
    })();
  }, [refreshMcpResources, type]);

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
      || resource.description.toLowerCase().includes(normalizedQuery)
      || resource.skillPackage?.slug.toLowerCase().includes(normalizedQuery)
      || resource.skillPackage?.files.some((path) => path.toLowerCase().includes(normalizedQuery))
      || resource.mcpTool?.serverLabel.toLowerCase().includes(normalizedQuery)
      || resource.mcpTool?.toolName.toLowerCase().includes(normalizedQuery)
      || resource.mcpTool?.command.toLowerCase().includes(normalizedQuery),
    );
  }, [query, resources]);

  const closeForm = () => {
    setShowForm(false);
    setEditingResourceId(null);
    setForm(EMPTY_RESOURCE_FORM);
    setNameFollowsSlug(true);
    setReadingZip(false);
    setZipError('');
  };

  const openCreateForm = () => {
    if (showForm && !editingResourceId) {
      closeForm();
      return;
    }
    setEditingResourceId(null);
    setForm(EMPTY_RESOURCE_FORM);
    setNameFollowsSlug(true);
    setZipError('');
    setShowForm(true);
  };

  const openEditForm = (resource: RecruiterResource) => {
    setEditingResourceId(resource.id);
    setForm({
      name: resource.name,
      description: resource.description,
      slug: resource.skillPackage?.slug ?? normalizeSkillSlug(resource.name),
      instructions: resource.skillPackage?.instructions ?? '',
      files: resource.skillPackage?.files ?? [],
      sourceZipName: resource.skillPackage?.sourceZipName ?? '',
    });
    setNameFollowsSlug(resource.name === resource.skillPackage?.slug);
    setZipError('');
    setShowForm(true);
    requestAnimationFrame(() => {
      document.querySelector('.rr-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleSkillZip = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setReadingZip(true);
    setZipError('');
    try {
      const parsed = await parseSkillArchive(file);
      setForm(parsed);
      setNameFollowsSlug(true);
    } catch (error) {
      setZipError(error instanceof Error ? error.message : 'The skill ZIP could not be read.');
    } finally {
      setReadingZip(false);
      input.value = '';
    }
  };

  const updateFilePath = (index: number, value: string) => {
    setForm((current) => ({
      ...current,
      files: current.files.map((path, fileIndex) => (fileIndex === index ? value : path)),
    }));
  };

  const removeFilePath = (index: number) => {
    setForm((current) => ({
      ...current,
      files: current.files.filter((_, fileIndex) => fileIndex !== index),
    }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = form.name.trim();
    const description = form.description.trim();
    const slug = normalizeSkillSlug(form.slug);
    const files = [...new Set(form.files.map((path) => path.trim()).filter(Boolean))];
    const hasSkillMarkdown = files.some(
      (path) => path.split('/').at(-1)?.toLowerCase() === 'skill.md',
    );
    if (!recruiterId || !name || !description) return;
    if (
      type === 'skill'
      && (!slug || !form.sourceZipName || files.length === 0 || !hasSkillMarkdown)
    ) {
      setZipError('Upload a valid skill ZIP that contains SKILL.md before saving.');
      return;
    }
    if (resources.some(
      (resource) => resource.id !== editingResourceId
        && resource.name.toLowerCase() === name.toLowerCase(),
    )) {
      toast.error(`A ${copy.singular} with this name already exists`);
      return;
    }
    if (
      type === 'skill'
      && resources.some(
        (resource) => resource.id !== editingResourceId && resource.skillPackage?.slug === slug,
      )
    ) {
      toast.error('A skill with this slug already exists');
      return;
    }

    const resource = {
      name,
      description,
      skillPackage: type === 'skill'
        ? {
          slug,
          instructions: form.instructions.trim(),
          files,
          sourceZipName: form.sourceZipName,
        }
        : undefined,
    };
    if (editingResourceId) {
      updateResource(recruiterId, type, editingResourceId, resource);
      toast.success(`${name} updated`);
    } else {
      addResource(recruiterId, type, resource);
      toast.success(`${copy.singular[0].toUpperCase()}${copy.singular.slice(1)} added to your library`);
    }
    closeForm();
  };

  const saveMcpTools = (
    selectedResources: Pick<RecruiterResource, 'name' | 'description' | 'mcpTool'>[],
    mcpConfig?: string,
  ) => {
    const validResources = selectedResources.filter(
      (resource): resource is typeof resource & { mcpTool: NonNullable<typeof resource.mcpTool> } =>
        Boolean(resource.mcpTool),
    );
    if (!recruiterId || validResources.length === 0) {
      return Promise.resolve(false);
    }

    const selectedTools = validResources.map(
      (resource) => resource.mcpTool.toolName,
    );
    const serverLabel = validResources[0].mcpTool.serverLabel;
    const existingServerId = editingResourceId
      ? resources.find(
          (resource) => resource.id === editingResourceId,
        )?.mcpTool?.serverId
      : undefined;

    return (
      existingServerId
        ? recruiterService.updateMcpServer(existingServerId, {
            serverLabel,
            mcpConfig,
            selectedTools,
          })
        : recruiterService.createMcpServer({
            serverLabel,
            mcpConfig,
            selectedTools,
          })
    )
      .then(async () => {
        await refreshMcpResources();
        toast.success(
          `${validResources.length} MCP tool${
            validResources.length === 1 ? '' : 's'
          } ${existingServerId ? 'updated' : 'registered'}`,
        );
        closeForm();
        return true;
      })
      .catch((error) => {
        toast.error(getApiErrorMessage(
          error,
          'The MCP server could not be saved',
        ));
        throw error;
      });
  };

  const confirmRemoval = async () => {
    if (!deleteTarget) return;
    if (type === 'mcpTool' && deleteTarget.mcpTool?.serverId) {
      const serverId = deleteTarget.mcpTool.serverId;
      const remainingTools = resources
        .filter((resource) => (
          resource.mcpTool?.serverId === serverId
          && resource.id !== deleteTarget.id
        ))
        .map((resource) => resource.mcpTool!.toolName);
      try {
        if (remainingTools.length > 0) {
          await recruiterService.updateMcpServer(serverId, {
            serverLabel: deleteTarget.mcpTool.serverLabel,
            selectedTools: remainingTools,
          });
        } else {
          await recruiterService.deleteMcpServer(serverId);
        }
        await refreshMcpResources();
        toast.success(`${deleteTarget.name} removed`);
        setDeleteTarget(null);
      } catch (error) {
        toast.error(getApiErrorMessage(
          error,
          'The MCP tool could not be removed',
        ));
      }
      return;
    }
    removeResource(recruiterId, type, deleteTarget.id);
    toast.success(`${deleteTarget.name} removed`);
    setDeleteTarget(null);
  };

  const userName = user?.name || 'Recruiter';
  const userEmail = user && 'companyEmail' in user ? user.companyEmail : '';
  const initials = userName.split(' ').map((name) => name[0]).join('').toUpperCase().slice(0, 2) || 'R';
  const editingResource = editingResourceId
    ? resources.find((resource) => resource.id === editingResourceId)
    : undefined;
  const editingServerResources = editingResource?.mcpTool?.serverId
    ? resources.filter((resource) => (
        resource.mcpTool?.serverId === editingResource.mcpTool?.serverId
      ))
    : editingResource
      ? [editingResource]
      : [];

  return (
    <WorkspaceShell
      eyebrow={copy.eyebrow}
      title={copy.title}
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
            {
              id: 'projects',
              label: 'Challenges',
              icon: Code2,
              badge: projectCount,
              onClick: () => navigate('/recruiter'),
            },
          ],
        },
        {
          label: 'AI Resources',
          items: [
            {
              id: 'skills',
              label: 'Skills',
              icon: BookOpenCheck,
              active: type === 'skill',
              onClick: () => navigate('/recruiter/skills'),
            },
            {
              id: 'mcp-tools',
              label: 'Tools',
              icon: Wrench,
              active: type === 'mcpTool',
              onClick: () => navigate('/recruiter/mcp-tools'),
            },
          ],
        },
      ]}
      showNotifications
      topbarActions={(
        <button className="rd-create-btn" type="button" onClick={showForm ? closeForm : openCreateForm}>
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
            <strong>Create here, enable in AI Settings</strong>
            <p>{copy.helper}</p>
          </div>
        </div>

        {showForm && type === 'mcpTool' && (
          <McpToolEditor
            key={editingResource?.id || 'new'}
            resource={editingResource}
            serverResources={editingServerResources}
            onCancel={closeForm}
            onSave={saveMcpTools}
          />
        )}

        {showForm && type === 'skill' && (
          <form className="rr-form" onSubmit={submit}>
            <div className="rr-form-heading">
              <div>
                <h2>{editingResourceId ? `Edit ${copy.singular}` : `Add ${copy.singular}`}</h2>
                <p>Upload a skill ZIP, review the populated package details, then edit anything that needs changing.</p>
              </div>
            </div>

            <div className="rr-skill-package">
              <label className={`rr-zip-drop${readingZip ? ' rr-zip-drop--loading' : ''}`}>
                <input
                  className="rr-skill-zip-input sr-only"
                  type="file"
                  accept=".zip,application/zip"
                  onChange={handleSkillZip}
                  disabled={readingZip}
                />
                <span className="rr-zip-icon">
                  {readingZip ? <FileArchive size={20} /> : <UploadCloud size={20} />}
                </span>
                <span className="rr-zip-copy">
                  <strong>
                    {readingZip
                      ? 'Reading skill package…'
                      : form.sourceZipName || 'Choose a skill ZIP'}
                  </strong>
                  <small>
                    {form.sourceZipName
                      ? `${form.files.length} included file${form.files.length === 1 ? '' : 's'} populated`
                      : 'The ZIP must contain SKILL.md and may include scripts, references, or assets.'}
                  </small>
                </span>
                <span className="rr-zip-action">
                  {form.sourceZipName ? 'Replace ZIP' : 'Upload ZIP'}
                </span>
              </label>
              {zipError && <p className="rr-zip-error" role="alert">{zipError}</p>}
            </div>

            <div className="rr-form-grid rr-form-grid--skill">
              <label>
                <span>Skill slug</span>
                <input
                  name="slug"
                  value={form.slug}
                  onChange={(event) => {
                    const slug = normalizeSkillSlug(event.target.value);
                    setForm((current) => ({
                      ...current,
                      slug,
                      name: nameFollowsSlug ? slug : current.name,
                    }));
                  }}
                  placeholder="spring-boot-review"
                  maxLength={64}
                  autoComplete="off"
                />
                <small className="rr-field-hint">Initially read from `name` in SKILL.md.</small>
              </label>
              <label>
                <span>Name</span>
                <input
                  name="name"
                  autoFocus={type !== 'skill'}
                  value={form.name}
                  onChange={(event) => {
                    setNameFollowsSlug(false);
                    setForm((current) => ({ ...current, name: event.target.value }));
                  }}
                  placeholder={type === 'skill' ? 'e.g. Spring Boot review' : 'e.g. GitHub issue search'}
                  maxLength={100}
                />
                <small className="rr-field-hint">Starts with the skill slug and remains editable.</small>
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

              <>
                <label className="rr-instructions-field">
                    <span>SKILL.md instructions</span>
                    <textarea
                      name="instructions"
                      value={form.instructions}
                      onChange={(event) => setForm((current) => ({
                        ...current,
                        instructions: event.target.value,
                      }))}
                      placeholder="Instructions from the SKILL.md body appear here."
                      rows={8}
                    />
                </label>

                <div className="rr-files-field">
                    <div className="rr-files-heading">
                      <div>
                        <span>Included files</span>
                        <small>Paths are populated relative to the skill folder and can be edited.</small>
                      </div>
                      <span className="rr-file-count">{form.files.length}</span>
                    </div>
                    {form.files.length > 0 ? (
                      <div className="rr-file-list">
                        {form.files.map((path, index) => (
                          <div className="rr-file-row" key={index}>
                            <FileText size={15} />
                            <input
                              value={path}
                              aria-label={`Included file ${index + 1}`}
                              onChange={(event) => updateFilePath(index, event.target.value)}
                            />
                            <button
                              type="button"
                              aria-label={`Remove ${path || `file ${index + 1}`}`}
                              title="Remove file from this library entry"
                              onClick={() => removeFilePath(index)}
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rr-files-empty">Upload a ZIP to populate its file manifest.</div>
                    )}
                </div>
              </>
            </div>
            <div className="rr-form-actions">
              <button type="button" className="rr-secondary-btn" onClick={closeForm}>Cancel</button>
              <button
                type="submit"
                className="rd-create-btn"
                disabled={
                  readingZip
                  || !form.name.trim()
                  || !form.description.trim()
                  || !form.slug
                  || !form.sourceZipName
                  || !form.files.some(
                    (path) => path.split('/').at(-1)?.toLowerCase() === 'skill.md',
                  )
                }
              >
                {editingResourceId ? <Pencil size={15} /> : <Plus size={15} />}
                {editingResourceId ? 'Save changes' : 'Add to library'}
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
                return (
                  <article className="rr-card" key={resource.id}>
                    <div className="rr-card-head">
                      <span className="rr-icon"><ResourceIcon size={18} /></span>
                      <span className="rr-card-actions">
                        <button
                          type="button"
                          className="rr-card-action rr-edit"
                          aria-label={`Edit ${resource.name}`}
                          title={`Edit ${resource.name}`}
                          onClick={() => openEditForm(resource)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="rr-card-action rr-remove"
                          aria-label={`Remove ${resource.name}`}
                          title={`Remove ${resource.name}`}
                          onClick={() => setDeleteTarget(resource)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </span>
                    </div>
                    {resource.skillPackage && (
                      <span className="rr-card-slug">{resource.skillPackage.slug}</span>
                    )}
                    <h3>{resource.name}</h3>
                    <p>{resource.description}</p>
                    {resource.skillPackage && (
                      <span className="rr-package-meta">
                        <FileArchive size={13} />
                        {resource.skillPackage.files.length} file
                        {resource.skillPackage.files.length === 1 ? '' : 's'}
                        <span aria-hidden="true">·</span>
                        <span title={resource.skillPackage.sourceZipName}>
                          {resource.skillPackage.sourceZipName}
                        </span>
                      </span>
                    )}
                    {resource.mcpTool && (
                      <>
                        <span className="rr-package-meta">
                          <Server size={13} />
                          <span title={resource.mcpTool.serverLabel}>
                            {resource.mcpTool.serverLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {resource.mcpTool.command}
                            {resource.mcpTool.args.length > 0
                              ? ` ${resource.mcpTool.args.join(' ')}`
                              : ''}
                          </span>
                        </span>
                        <span className="rr-mcp-card-verified">
                          <CheckCircle2 size={12} /> Live-discovered tool
                        </span>
                      </>
                    )}
                    {type === 'mcpTool' && !resource.mcpTool && (
                      <span className="rr-mcp-card-unverified">
                        Verification required — edit and test this legacy entry
                      </span>
                    )}
                    <span className="rr-usage">
                      <Code2 size={13} />
                      Configure per challenge in AI Settings
                    </span>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rr-empty">
              <span><ResourceIcon size={24} /></span>
              <h3>{query ? `No matching ${copy.plural}` : `No ${copy.plural} yet`}</h3>
              <p>
                {query
                  ? 'Try another search.'
                  : `Add your first ${copy.singular}, then enable it from a challenge’s AI Settings.`}
              </p>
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
