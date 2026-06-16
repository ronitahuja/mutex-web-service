import React from 'react';
import { Clock, Tag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { DifficultyBadge } from './ui/Badge';
import type { Project } from '../types';

const languageColors: Record<string, string> = {
  javascript: '#f7df1e',
  typescript: '#3178c6',
  python: '#3776ab',
  java: '#ed8b00',
  go: '#00add8',
  rust: '#000000',
  cpp: '#00599c',
  default: '#6b7280',
};

const categoryColors: Record<string, string> = {
  frontend: '#8b5cf6',
  backend: '#10b981',
  fullstack: '#f59e0b',
};

interface ProjectCardProps {
  Project: Project;
  onClick?: () => void;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ Project, onClick }) => {
  const navigate = useNavigate();

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else {
      navigate(`/practice?start=${Project.id}`);
    }
  };

  const primaryLang = Project.languages && Project.languages.length > 0 ? Project.languages[0] : 'default';
  const langColor = languageColors[primaryLang.toLowerCase()] || languageColors.default;

  return (
    <div className={`project-card ${Project.status === 'DRAFT' ? 'project-card-draft' : ''}`} onClick={handleClick} role="button" tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
      aria-label={`${Project.name} - ${Project.difficulty}`}
    >
      <div className="project-card-header">
        <div className="project-card-title-group">
          <div className="project-card-lang-dot" style={{ backgroundColor: langColor }} title={primaryLang} />
        </div>
        <span className="project-card-category" style={{ color: categoryColors[Project.category] || '#6b7280' }}>
          {Project.category}
        </span>
        <DifficultyBadge difficulty={Project.difficulty} />
      </div>

      <h3 className="project-card-title">{Project.name}</h3>
      <p className="project-card-desc">{Project.description}</p>

      <div className="project-card-tags">
        {Project.tags.slice(0, 3).map((tag) => (
          <span key={tag} className="project-card-tag">
            <Tag size={10} />
            {tag}
          </span>
        ))}
        {Project.tags.length > 3 && (
          <span className="project-card-tag">+{Project.tags.length - 3}</span>
        )}
      </div>

      <div className="project-card-footer">
        <span className="project-card-time">
          <Clock size={13} />
          {Project.estimatedMinutes} min
        </span>
        <span className="project-card-lang">{Project.languages && Project.languages.length > 0 ? Project.languages.join(', ') : 'Unknown'}</span>
      </div>
    </div>
  );
};

export const CreateProjectCard: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  return (
    <div
      className="project-card project-card-create"
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
      aria-label="Create empty project"
    >
      <div className="create-card-icon">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      </div>
      <h3 className="create-card-title">Start Empty Project</h3>
      <p className="create-card-desc">Begin from scratch with your own code</p>
    </div>
  );
};
