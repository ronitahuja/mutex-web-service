import React from 'react';
import { Search, X } from 'lucide-react';

interface FilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  language: string;
  onLanguageChange: (value: string) => void;
  difficulty: string;
  onDifficultyChange: (value: string) => void;
  totalCount: number;
}

const categories = ['All', 'frontend', 'backend', 'fullstack'];
const languages = ['All', 'JavaScript', 'TypeScript', 'Python', 'Java', 'Go'];
const difficulties = ['All', 'EASY', 'MEDIUM', 'HARD'];

export const FilterBar: React.FC<FilterBarProps> = ({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  language,
  onLanguageChange,
  difficulty,
  onDifficultyChange,
  totalCount,
}) => {
  const hasFilters = category !== 'All' || language !== 'All' || difficulty !== 'All' || search;

  const clearAll = () => {
    onSearchChange('');
    onCategoryChange('All');
    onLanguageChange('All');
    onDifficultyChange('All');
  };

  return (
    <div className="filter-bar">
      <div className="filter-search-row">
        <div className="filter-search">
          <Search size={16} className="filter-search-icon" />
          <input
            type="text"
            className="filter-search-input"
            placeholder="Search problems..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            id="filter-search-input"
          />
          {search && (
            <button className="filter-search-clear" onClick={() => onSearchChange('')} aria-label="Clear search">
              <X size={14} />
            </button>
          )}
        </div>
        <span className="filter-count">{totalCount} Problems</span>
      </div>

      <div className="filter-groups">
        <div className="filter-group">
          <span className="filter-group-label">Category</span>
          <div className="filter-chips">
            {categories.map((cat) => (
              <button
                key={cat}
                className={`filter-chip ${category === cat ? 'filter-chip-active' : ''}`}
                onClick={() => onCategoryChange(cat)}
                id={`filter-category-${cat}`}
              >
                {cat === 'All' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <span className="filter-group-label">Difficulty</span>
          <div className="filter-chips">
            {difficulties.map((diff) => (
              <button
                key={diff}
                className={`filter-chip ${difficulty === diff ? 'filter-chip-active' : ''} ${
                  diff === 'EASY' ? 'filter-chip-easy' : diff === 'MEDIUM' ? 'filter-chip-medium' : diff === 'HARD' ? 'filter-chip-hard' : ''
                }`}
                onClick={() => onDifficultyChange(diff)}
                id={`filter-difficulty-${diff}`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <span className="filter-group-label">Language</span>
          <div className="filter-chips">
            {languages.map((lang) => (
              <button
                key={lang}
                className={`filter-chip ${language === lang ? 'filter-chip-active' : ''}`}
                onClick={() => onLanguageChange(lang)}
                id={`filter-language-${lang}`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        {hasFilters && (
          <button className="filter-clear-all" onClick={clearAll}>
            <X size={14} />
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
};
