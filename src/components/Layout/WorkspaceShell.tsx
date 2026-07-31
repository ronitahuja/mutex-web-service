import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  Building2,
  ChevronDown,
  LogOut,
  Menu,
  Palette,
  Pencil,
  Upload,
  UserRound,
  X,
} from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { RecruiterNotificationBell } from '../RecruiterNotificationBell';
import {
  getTenantThemeStyle,
  normalizeTenantThemeColor,
  TENANT_THEME_OPTIONS,
} from '../../utils/tenantTheme';
import {
  readReloadDraft,
  useReloadDraft,
} from '../../hooks/useReloadDraft';

export interface WorkspaceNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  active?: boolean;
  badge?: string | number;
  onClick: () => void;
}

export interface WorkspaceNavSection {
  label: string;
  items: WorkspaceNavItem[];
}

export interface WorkspaceOrganizationSettings {
  tenantAdminName?: string;
  tenantAdminEmail?: string;
  tenantAdminPhone?: string;
  companyName: string;
  logoUrl?: string;
  themeColor: string;
  onSave: (branding: {
    companyName: string;
    themeColor: string;
    logo?: File;
  }) => Promise<void>;
}

interface WorkspaceShellProps {
  eyebrow: string;
  title: string;
  userName: string;
  userDetail?: string;
  initials: string;
  navigation: WorkspaceNavSection[];
  onBrandClick: () => void;
  onLogout: () => void;
  onUpdateProfile: (name: string) => Promise<void>;
  profileLabel: string;
  brandName?: string;
  brandLogoUrl?: string;
  themeColor?: string;
  showNotifications?: boolean;
  showTopbarUserName?: boolean;
  organizationSettings?: WorkspaceOrganizationSettings;
  organizationNavigationLabel?: string;
  topbarActions?: ReactNode;
  children: ReactNode;
}

type WorkspaceFormDraft = {
  profileEditorOpen: boolean;
  profileName: string;
  organizationEditorOpen: boolean;
  organizationName: string;
  organizationThemeColor: string;
};

export function WorkspaceShell({
  eyebrow,
  title,
  userName,
  userDetail,
  initials,
  navigation,
  onBrandClick,
  onLogout,
  onUpdateProfile,
  profileLabel,
  brandName = 'Mutex',
  brandLogoUrl,
  themeColor,
  showNotifications = false,
  showTopbarUserName = false,
  organizationSettings,
  organizationNavigationLabel,
  topbarActions,
  children,
}: WorkspaceShellProps) {
  const workspaceFormDraftKey = `mutex:workspace-form:${
    userDetail || profileLabel
  }`;
  const [initialWorkspaceFormDraft] = useState(() => readReloadDraft<WorkspaceFormDraft>(
    workspaceFormDraftKey,
    {
      profileEditorOpen: false,
      profileName: userName,
      organizationEditorOpen: false,
      organizationName: '',
      organizationThemeColor: '',
    },
  ));
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [profileEditorOpen, setProfileEditorOpen] = useState(
    initialWorkspaceFormDraft.profileEditorOpen,
  );
  const [profileName, setProfileName] = useState(
    initialWorkspaceFormDraft.profileName,
  );
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [organizationEditorOpen, setOrganizationEditorOpen] =
    useState(initialWorkspaceFormDraft.organizationEditorOpen);
  const [organizationName, setOrganizationName] = useState(
    initialWorkspaceFormDraft.organizationName,
  );
  const [organizationThemeColor, setOrganizationThemeColor] =
    useState(initialWorkspaceFormDraft.organizationThemeColor);
  const [organizationLogo, setOrganizationLogo] =
    useState<File | null>(null);
  const [organizationSaving, setOrganizationSaving] = useState(false);
  const [organizationError, setOrganizationError] = useState('');
  const [failedBrandLogoUrl, setFailedBrandLogoUrl] = useState<string | null>(
    null,
  );
  const persistedWorkspaceFormDraft = useMemo<WorkspaceFormDraft>(() => ({
    profileEditorOpen,
    profileName,
    organizationEditorOpen,
    organizationName,
    organizationThemeColor,
  }), [
    organizationEditorOpen,
    organizationName,
    organizationThemeColor,
    profileEditorOpen,
    profileName,
  ]);
  useReloadDraft(workspaceFormDraftKey, persistedWorkspaceFormDraft);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const resolvedBrandName = brandName.trim() || 'Mutex';
  const showTenantLogo = Boolean(
    brandLogoUrl && failedBrandLogoUrl !== brandLogoUrl,
  );
  const selectedOrganizationLogoUrl = useMemo(
    () => organizationLogo
      ? URL.createObjectURL(organizationLogo)
      : undefined,
    [organizationLogo],
  );
  const organizationLogoPreviewUrl = selectedOrganizationLogoUrl
    ?? organizationSettings?.logoUrl;

  useEffect(() => () => {
    if (selectedOrganizationLogoUrl) {
      URL.revokeObjectURL(selectedOrganizationLogoUrl);
    }
  }, [selectedOrganizationLogoUrl]);

  useEffect(() => {
    if (!accountMenuOpen) return;

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!accountMenuRef.current?.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountMenuOpen(false);
    };

    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [accountMenuOpen]);

  useEffect(() => {
    if (!profileEditorOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !profileSaving) setProfileEditorOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [profileEditorOpen, profileSaving]);

  useEffect(() => {
    if (!organizationEditorOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !organizationSaving) {
        setOrganizationEditorOpen(false);
      }
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [organizationEditorOpen, organizationSaving]);

  const navigate = (item: WorkspaceNavItem) => {
    item.onClick();
    setSidebarOpen(false);
  };

  const openProfileEditor = () => {
    setAccountMenuOpen(false);
    setProfileName(userName);
    setProfileError('');
    setProfileEditorOpen(true);
  };

  const openOrganizationEditor = () => {
    if (!organizationSettings) return;
    setAccountMenuOpen(false);
    setOrganizationName(organizationSettings.companyName);
    setOrganizationThemeColor(normalizeTenantThemeColor(
      organizationSettings.themeColor,
    ));
    setOrganizationLogo(null);
    setOrganizationError('');
    setOrganizationEditorOpen(true);
  };

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = profileName.trim();
    if (name.length < 2) {
      setProfileError('Enter a name with at least 2 characters.');
      return;
    }

    setProfileSaving(true);
    setProfileError('');
    try {
      await onUpdateProfile(name);
      setProfileEditorOpen(false);
    } catch {
      setProfileError('Could not update your profile. Please try again.');
    } finally {
      setProfileSaving(false);
    }
  };

  const saveOrganization = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!organizationSettings) return;
    const companyName = organizationName.trim();
    if (!companyName) {
      setOrganizationError('Enter the company name.');
      return;
    }
    if (!organizationLogoPreviewUrl) {
      setOrganizationError('Choose a company logo.');
      return;
    }

    setOrganizationSaving(true);
    setOrganizationError('');
    try {
      await organizationSettings.onSave({
        companyName,
        themeColor: normalizeTenantThemeColor(
          organizationThemeColor,
        ),
        logo: organizationLogo || undefined,
      });
      setOrganizationEditorOpen(false);
      setOrganizationLogo(null);
    } catch {
      setOrganizationError(
        'Could not update organization branding. Please try again.',
      );
    } finally {
      setOrganizationSaving(false);
    }
  };

  const signOut = () => {
    setAccountMenuOpen(false);
    onLogout();
  };

  return (
    <div
      className="mw-shell"
      style={themeColor ? getTenantThemeStyle(themeColor) : undefined}
    >
      <button
        type="button"
        className={`mw-scrim${sidebarOpen ? ' mw-scrim--visible' : ''}`}
        aria-label="Close navigation"
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`mw-sidebar${sidebarOpen ? ' mw-sidebar--open' : ''}`}>
        <div className="mw-sidebar-head">
          <button
            type="button"
            className="mw-brand"
            onClick={onBrandClick}
            aria-label={`${resolvedBrandName} home`}
          >
            <span className="mw-brand-mark">
              {brandLogoUrl && showTenantLogo ? (
                <img
                  src={brandLogoUrl}
                  alt=""
                  aria-hidden="true"
                  className="mw-brand-image"
                  draggable={false}
                  onError={() => setFailedBrandLogoUrl(brandLogoUrl)}
                />
              ) : (
                <BrandLogo />
              )}
            </span>
            <span className="mw-brand-name" title={resolvedBrandName}>
              {resolvedBrandName}
            </span>
          </button>
          <button
            type="button"
            className="mw-icon-button mw-sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="mw-nav" aria-label="Workspace navigation">
          {navigation.map((section) => (
            <div className="mw-nav-section" key={section.label}>
              <span className="mw-nav-label">{section.label}</span>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`mw-nav-item${item.active ? ' mw-nav-item--active' : ''}`}
                    aria-current={item.active ? 'page' : undefined}
                    onClick={() => navigate(item)}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                    {item.badge !== undefined && <small>{item.badge}</small>}
                  </button>
                );
              })}
            </div>
          ))}
          {organizationSettings && organizationNavigationLabel && (
            <div className="mw-nav-section">
              <span className="mw-nav-label">Settings</span>
              <button
                type="button"
                className="mw-nav-item"
                onClick={() => {
                  openOrganizationEditor();
                  setSidebarOpen(false);
                }}
              >
                <Palette size={17} />
                <span>{organizationNavigationLabel}</span>
              </button>
            </div>
          )}
        </nav>

        <div className="mw-sidebar-foot">
          <div className="mw-profile">
            <span className="mw-profile-avatar">{initials}</span>
            <span className="mw-profile-copy">
              <strong>{userName}</strong>
              {userDetail && <small>{userDetail}</small>}
            </span>
            <button type="button" className="mw-logout" onClick={onLogout} aria-label="Sign out" title="Sign out">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      <div className="mw-main">
        <header className="mw-topbar">
          <div className="mw-topbar-title">
            <button
              type="button"
              className="mw-icon-button mw-menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={19} />
            </button>
            <div>
              <span>{eyebrow}</span>
              <strong>{title}</strong>
            </div>
          </div>

          <div className="mw-topbar-actions">
            {topbarActions}
            {showNotifications && (
              <RecruiterNotificationBell />
            )}
            <div className="mw-account" ref={accountMenuRef}>
              <button
                type="button"
                className="mw-account-trigger"
                aria-label={`Open account menu for ${userName}`}
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                onClick={() => setAccountMenuOpen((open) => !open)}
              >
                <span className="mw-topbar-avatar" aria-hidden="true">{initials}</span>
                {showTopbarUserName && (
                  <span className="mw-account-trigger-name" title={userName}>
                    {userName}
                  </span>
                )}
                <ChevronDown size={14} className={`mw-account-chevron${accountMenuOpen ? ' mw-account-chevron--open' : ''}`} />
              </button>

              {accountMenuOpen && (
                <div className="mw-account-menu" role="menu" aria-label="Account options">
                  <div className="mw-account-summary">
                    <span className="mw-account-summary-avatar">{initials}</span>
                    <span>
                      <strong>{userName}</strong>
                      {userDetail && <small>{userDetail}</small>}
                    </span>
                  </div>
                  <div className="mw-account-role"><UserRound size={14} /> {profileLabel}</div>
                  <div className="mw-account-divider" />
                  <button type="button" role="menuitem" className="mw-account-item" onClick={openProfileEditor}>
                    <Pencil size={16} />
                    <span><strong>Edit profile</strong><small>Update your display name</small></span>
                  </button>
                  <div className="mw-account-divider" />
                  <button type="button" role="menuitem" className="mw-account-item mw-account-item--danger" onClick={signOut}>
                    <LogOut size={16} />
                    <span><strong>Sign out</strong><small>End this session securely</small></span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mw-content">{children}</main>
      </div>

      {profileEditorOpen && (
        <div
          className="mw-profile-dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !profileSaving) setProfileEditorOpen(false);
          }}
        >
          <section className="mw-profile-dialog" role="dialog" aria-modal="true" aria-labelledby="mw-profile-dialog-title">
            <div className="mw-profile-dialog-head">
              <div className="mw-profile-dialog-heading">
                <span className="mw-profile-dialog-icon"><UserRound size={20} /></span>
                <div>
                  <h2 id="mw-profile-dialog-title">Edit profile</h2>
                  <p>Keep your account details up to date.</p>
                </div>
              </div>
              <button
                type="button"
                className="mw-profile-dialog-close"
                aria-label="Close profile editor"
                disabled={profileSaving}
                onClick={() => setProfileEditorOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={saveProfile}>
              <div className="mw-profile-dialog-identity">
                <span className="mw-profile-dialog-avatar">{initials}</span>
                <span><strong>{profileLabel}</strong><small>Mutex account</small></span>
              </div>

              <label className="mw-profile-dialog-field">
                <span>Display name</span>
                <input
                  autoFocus
                  type="text"
                  value={profileName}
                  maxLength={120}
                  disabled={profileSaving}
                  onChange={(event) => {
                    setProfileName(event.target.value);
                    if (profileError) setProfileError('');
                  }}
                />
              </label>

              <label className="mw-profile-dialog-field">
                <span>Email address</span>
                <input type="email" value={userDetail || ''} readOnly />
                <small>contact your admin to change the email</small>
              </label>

              {profileError && <p className="mw-profile-dialog-error" role="alert">{profileError}</p>}

              <div className="mw-profile-dialog-actions">
                <button type="button" className="mw-profile-dialog-cancel" disabled={profileSaving} onClick={() => setProfileEditorOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="mw-profile-dialog-save" disabled={profileSaving || profileName.trim() === userName.trim()}>
                  {profileSaving ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {organizationEditorOpen && organizationSettings && (
        <div
          className="mw-profile-dialog-backdrop"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget
              && !organizationSaving
            ) {
              setOrganizationEditorOpen(false);
            }
          }}
        >
          <section
            className="mw-profile-dialog mw-organization-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mw-organization-dialog-title"
          >
            <div className="mw-profile-dialog-head">
              <div className="mw-profile-dialog-heading">
                <span className="mw-profile-dialog-icon">
                  <Building2 size={20} />
                </span>
                <div>
                  <h2 id="mw-organization-dialog-title">
                    Organization settings
                  </h2>
                  <p>Shared with every recruiter in your organization.</p>
                </div>
              </div>
              <button
                type="button"
                className="mw-profile-dialog-close"
                aria-label="Close organization settings"
                disabled={organizationSaving}
                onClick={() => setOrganizationEditorOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={saveOrganization}>
              <div className="mw-organization-fixed">
                <span>
                  <small>Organization admin name</small>
                  <strong>
                    {organizationSettings.tenantAdminName || '—'}
                  </strong>
                </span>
                <span>
                  <small>Organization admin email</small>
                  <strong>
                    {organizationSettings.tenantAdminEmail || '—'}
                  </strong>
                </span>
                <span>
                  <small>Phone</small>
                  <strong>
                    {organizationSettings.tenantAdminPhone || '—'}
                  </strong>
                </span>
                <p>
                  Account identity details remain unchanged here. Company
                  branding is shared across every workspace in your organization.
                </p>
              </div>

              <label className="mw-profile-dialog-field">
                <span>Company name</span>
                <input
                  autoFocus
                  type="text"
                  value={organizationName}
                  maxLength={160}
                  required
                  disabled={organizationSaving}
                  onChange={(event) => {
                    setOrganizationName(event.target.value);
                    if (organizationError) setOrganizationError('');
                  }}
                />
              </label>

              <div className="mw-organization-field">
                <span>Company logo</span>
                <div className="ad-logo-field">
                  <span className="ad-logo-preview">
                    {organizationLogoPreviewUrl ? (
                      <img
                        src={organizationLogoPreviewUrl}
                        alt={`${organizationName || 'Company'} logo preview`}
                      />
                    ) : (
                      <Building2 size={22} aria-hidden="true" />
                    )}
                  </span>
                  <span className="ad-logo-copy">
                    <strong>
                      {organizationLogo
                        ? organizationLogo.name
                        : organizationSettings.logoUrl
                          ? 'Current logo uploaded'
                          : 'Choose a company logo'}
                    </strong>
                    <small>PNG, JPG, GIF, WebP, or SVG.</small>
                    <input
                      id="workspace-organization-logo"
                      className="ad-logo-input"
                      type="file"
                      accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
                      required={!organizationSettings.logoUrl}
                      disabled={organizationSaving}
                      onChange={event => {
                        setOrganizationLogo(
                          event.target.files?.[0] || null,
                        );
                        if (organizationError) setOrganizationError('');
                      }}
                    />
                    <label
                      className="ad-logo-upload"
                      htmlFor="workspace-organization-logo"
                    >
                      <Upload size={14} aria-hidden="true" />
                      {organizationSettings.logoUrl
                        ? 'Replace logo'
                        : 'Choose logo'}
                    </label>
                  </span>
                </div>
              </div>

              <div className="mw-organization-field">
                <span>Theme</span>
                <fieldset className="ad-theme-options">
                  <legend>
                    Select the accent color used across your organization.
                  </legend>
                  <div className="ad-theme-grid">
                    {TENANT_THEME_OPTIONS.map(theme => (
                      <label
                        className={`ad-theme-option${
                          organizationThemeColor === theme.primary
                            ? ' ad-theme-option--selected'
                            : ''
                        }`}
                        key={theme.primary}
                        style={{
                          '--theme-option-color': theme.primary,
                          '--theme-option-container':
                            theme.primaryContainer,
                        } as CSSProperties}
                      >
                        <input
                          type="radio"
                          name="workspace-organization-theme"
                          value={theme.primary}
                          required
                          disabled={organizationSaving}
                          checked={
                            organizationThemeColor === theme.primary
                          }
                          onChange={() => setOrganizationThemeColor(
                            theme.primary,
                          )}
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
              </div>

              {organizationError && (
                <p className="mw-profile-dialog-error" role="alert">
                  {organizationError}
                </p>
              )}

              <div className="mw-profile-dialog-actions">
                <button
                  type="button"
                  className="mw-profile-dialog-cancel"
                  disabled={organizationSaving}
                  onClick={() => setOrganizationEditorOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="mw-profile-dialog-save"
                  disabled={organizationSaving}
                >
                  {organizationSaving ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
