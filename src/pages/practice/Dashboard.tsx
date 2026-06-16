import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, Code2, ChevronDown, Plus, Search } from 'lucide-react';
import { projectService } from '../../services/projectService';
import { useAuthStore } from '../../store/authStore';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { LoadingSkeleton } from '../../components/ui/Spinner';
import type { Project } from '../../types';
import toast from 'react-hot-toast';

// Mock Projects removed. Expect data from backend.

const DIFFICULTY_OPTIONS = ['All', 'Easy', 'Medium', 'Hard'];
const CATEGORY_OPTIONS = ['All Topics', 'Frontend', 'Backend', 'Fullstack'];
const LANGUAGE_OPTIONS = ['All Languages', 'JavaScript', 'TypeScript', 'Python', 'Java', 'Go'];

function diffClass(d: string) {
  if (d === 'EASY') return 'lc-diff-easy';
  if (d === 'MEDIUM') return 'lc-diff-medium';
  if (d === 'HARD') return 'lc-diff-hard';
  return '';
}

function diffLabel(d: string) {
  if (d === 'EASY') return 'Easy';
  if (d === 'MEDIUM') return 'Medium';
  if (d === 'HARD') return 'Hard';
  return d;
}

export const PracticeDashboard: React.FC = () => {
  const { user, logout, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Auth guard
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login?role=practice');
    }
  }, [isAuthenticated]);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [language, setLanguage] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [activeNavTab, setActiveNavTab] = useState('Problems');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [dropdownOpen]);

  const { data: Projects, isLoading } = useQuery({
    queryKey: ['Projects'],
    queryFn: () => projectService.getTemplates(),
    staleTime: 5 * 60 * 1000,
  });

  const createEmptyMutation = useMutation({
    mutationFn: ({ name, description }: { name: string; description: string }) =>
      projectService.createEmpty(name, description),
    onSuccess: (project: any) => {
      toast.success('Project created!');
      queryClient.invalidateQueries({ queryKey: ['my-projects'] });
      navigate(`/practice/project/${project.id}`);
    },
    onError: () => toast.error('Failed to create project'),
  });

  const startProjectMutation = useMutation({
    mutationFn: (ProjectId: string) => projectService.createFromTemplate(ProjectId),
    onSuccess: (project: any) => {
      toast.success('Project started!');
      navigate(`/practice/project/${project.id}`);
    },
    onError: () => toast.error('Failed to start project'),
  });

  const filtered = useMemo(() => {
    const list = Projects || [];
    return list.filter((t: any) => {
      const matchSearch = !search || t.name.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase());
      const matchCat = category === 'All' || t.category?.toLowerCase() === category.toLowerCase();
      const matchLang = language === 'All' || (t.languages && t.languages.some((l: string) => l.toLowerCase() === language.toLowerCase()));
      const matchDiff =
        difficulty === 'All' ||
        (difficulty === 'Easy' && t.difficulty === 'EASY') ||
        (difficulty === 'Medium' && t.difficulty === 'MEDIUM') ||
        (difficulty === 'Hard' && t.difficulty === 'HARD');
      return matchSearch && matchCat && matchLang && matchDiff;
    });
  }, [Projects, search, category, language, difficulty]);

  const displayName = user ? (user as { name: string }).name : 'Guest';
  const userEmail = user ? (user as { email?: string }).email ?? '' : '';
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="lc-page">
      {/* ── LeetCode-style navbar ─────────────────────────────────── */}
      <nav className="lc-nav">
        {/* Logo */}
        <div className="lc-nav-logo" onClick={() => navigate('/')} role="button" tabIndex={0} aria-label="Home">
          <Code2 size={20} color="#f97316" />
          <span className="lc-nav-logo-text">mutex</span>
        </div>

        {/* Center tabs */}
        <div className="lc-nav-tabs">
          {['Problems', 'Discuss', 'Contest'].map((tab) => (
            <button
              key={tab}
              className={`lc-nav-tab ${activeNavTab === tab ? 'lc-nav-tab--active' : ''}`}
              onClick={() => setActiveNavTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Right side */}
        <div className="lc-nav-right">
          <button className="lc-premium-btn" id="premium-btn">Premium</button>
          <button className="lc-icon-btn" aria-label="Notifications" id="notifications-btn">
            <Bell size={18} />
          </button>

          {/* Avatar with dropdown */}
          <div className="lc-avatar-wrap" ref={dropdownRef}>
            <button
              className="lc-avatar"
              onClick={() => setDropdownOpen((p) => !p)}
              id="profile-avatar-btn"
              aria-label="Profile menu"
              aria-expanded={dropdownOpen}
            >
              {initials}
            </button>

            {dropdownOpen && (
              <div className="lc-dropdown" role="menu">
                <div className="lc-dropdown-header">
                  <div className="lc-dropdown-name">{displayName}</div>
                  <div className="lc-dropdown-email">{userEmail}</div>
                </div>
                <button className="lc-dropdown-item" role="menuitem" id="view-profile-btn"
                  onClick={() => { setDropdownOpen(false); }}>
                  View Profile
                </button>
                <button className="lc-dropdown-item" role="menuitem" id="settings-btn"
                  onClick={() => { setDropdownOpen(false); }}>
                  Settings
                </button>
                <div className="lc-dropdown-divider" />
                <button className="lc-dropdown-item lc-dropdown-item--danger" role="menuitem" id="sign-out-btn"
                  onClick={() => { logout(); navigate('/'); }}>
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* ── Main content ──────────────────────────────────────────── */}
      <main className="lc-main">
        {/* Filter row */}
        <div className="lc-filter-row">
          {/* Difficulty tabs */}
          <div className="lc-filter-tabs">
            {DIFFICULTY_OPTIONS.map((d) => (
              <button
                key={d}
                className={`lc-filter-tab ${difficulty === d || (difficulty === 'All' && d === 'All') ? 'lc-filter-tab--active' : ''}`}
                onClick={() => setDifficulty(d)}
                id={`filter-diff-${d.toLowerCase()}`}
              >
                {d}
              </button>
            ))}
          </div>

          {/* Category dropdown */}
          <div className="lc-filter-select-wrap">
            <select
              className="lc-filter-select"
              value={category}
              onChange={(e) => {
                const v = e.target.value;
                setCategory(v === 'All Topics' ? 'All' : v);
              }}
              id="filter-category-select"
            >
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c} value={c === 'All Topics' ? 'All' : c}>{c}</option>
              ))}
            </select>
            <ChevronDown size={14} className="lc-filter-select-icon" />
          </div>

          {/* Language dropdown */}
          <div className="lc-filter-select-wrap">
            <select
              className="lc-filter-select"
              value={language}
              onChange={(e) => {
                const v = e.target.value;
                setLanguage(v === 'All Languages' ? 'All' : v);
              }}
              id="filter-language-select"
            >
              {LANGUAGE_OPTIONS.map((l) => (
                <option key={l} value={l === 'All Languages' ? 'All' : l}>{l}</option>
              ))}
            </select>
            <ChevronDown size={14} className="lc-filter-select-icon" />
          </div>

          {/* Spacer */}
          <div style={{ flex: 1 }} />

          {/* New project button */}
          <button
            className="lc-new-project-btn"
            onClick={() => setShowCreateModal(true)}
            id="create-project-button"
          >
            <Plus size={15} />
            New Project
          </button>

          {/* Search */}
          <div className="lc-search-wrap">
            <Search size={14} className="lc-search-icon" />
            <input
              type="text"
              className="lc-search"
              placeholder="Search questions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              id="search-problems-input"
            />
          </div>
        </div>

        {/* Problem table */}
        <div className="lc-table-wrap">
          {isLoading ? (
            <div style={{ padding: '24px' }}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} style={{ marginBottom: '12px' }}>
                  <LoadingSkeleton height="18px" width={`${60 + i * 5}%`} className="mb-2" />
                </div>
              ))}
            </div>
          ) : (
            <table className="lc-table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Title</th>
                  <th>Difficulty</th>
                  <th>Category</th>
                  <th>Language</th>
                  <th>Est. Time</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="lc-empty-row">
                      <Code2 size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
                      <div>No problems found</div>
                      <small>Try adjusting your filters</small>
                    </td>
                  </tr>
                ) : (
                  filtered.map((Project: Project) => (
                    <tr key={Project.id} id={`problem-row-${Project.id}`}>
                      <td>
                        <span className="lc-status-dot" title="Not completed" />
                      </td>
                      <td>
                        <button
                          className="lc-problem-title"
                          onClick={() => startProjectMutation.mutate(Project.id)}
                          id={`problem-title-${Project.id}`}
                        >
                          {Project.name}
                        </button>
                        <div className="lc-tags">
                          {Project.tags?.map((tag) => (
                            <span key={tag} className="lc-tag">{tag}</span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <span className={diffClass(Project.difficulty)}>{diffLabel(Project.difficulty)}</span>
                      </td>
                      <td className="lc-category-cell">
                        {Project.category ? Project.category.charAt(0).toUpperCase() + Project.category.slice(1) : '—'}
                      </td>
                      <td className="lc-lang-cell">{Project.languages?.join(', ')}</td>
                      <td className="lc-time-cell">{Project.estimatedMinutes} min</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {/* Create Project Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create Empty Project"
        size="sm"
      >
        <div className="create-project-modal">
          <Input
            label="Project Name"
            placeholder="My Awesome Project"
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
            id="new-project-name"
          />
          <Input
            label="Description (optional)"
            placeholder="What will you build?"
            value={newProjectDesc}
            onChange={(e) => setNewProjectDesc(e.target.value)}
            id="new-project-desc"
          />
          <div className="modal-footer-actions">
            <Button variant="ghost" onClick={() => setShowCreateModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              loading={createEmptyMutation.isPending}
              onClick={() => {
                if (!newProjectName.trim()) { toast.error('Project name is required'); return; }
                createEmptyMutation.mutate({ name: newProjectName, description: newProjectDesc });
              }}
              id="create-project-confirm"
            >
              Create Project
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
