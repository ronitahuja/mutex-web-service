import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Bell, ChevronDown, LogOut, Menu, Pencil, UserRound, X } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';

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
  showNotifications?: boolean;
  topbarActions?: ReactNode;
  children: ReactNode;
}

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
  showNotifications = false,
  topbarActions,
  children,
}: WorkspaceShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [profileEditorOpen, setProfileEditorOpen] = useState(false);
  const [profileName, setProfileName] = useState(userName);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const accountMenuRef = useRef<HTMLDivElement>(null);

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

  const signOut = () => {
    setAccountMenuOpen(false);
    onLogout();
  };

  return (
    <div className="mw-shell">
      <button
        type="button"
        className={`mw-scrim${sidebarOpen ? ' mw-scrim--visible' : ''}`}
        aria-label="Close navigation"
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`mw-sidebar${sidebarOpen ? ' mw-sidebar--open' : ''}`}>
        <div className="mw-sidebar-head">
          <button type="button" className="mw-brand" onClick={onBrandClick} aria-label="Mutex home">
            <span className="mw-brand-mark"><BrandLogo /></span>
            <span className="mw-brand-name">mutex</span>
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
              <button type="button" className="mw-icon-button" aria-label="Notifications">
                <Bell size={17} />
              </button>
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
                <small>Your login email cannot be changed from this menu.</small>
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
    </div>
  );
}
