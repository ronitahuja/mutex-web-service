import { useLayoutEffect, useRef } from 'react';
import { LoaderCircle } from 'lucide-react';
import { getTenantThemeStyle } from '../utils/tenantTheme';

interface ProjectIndexingBlockerProps {
  projectName?: string;
  themeColor?: string;
}

export function ProjectIndexingBlocker({
  projectName,
  themeColor,
}: ProjectIndexingBlockerProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const previousBodyOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;
    const bodyWasLocked = document.body.classList.contains('ps-scroll-locked');
    const rootWasLocked = document.documentElement.classList.contains('ps-scroll-locked');

    document.body.classList.add('ps-scroll-locked');
    document.documentElement.classList.add('ps-scroll-locked');
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    dialogRef.current?.focus();

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousRootOverflow;
      if (!bodyWasLocked) document.body.classList.remove('ps-scroll-locked');
      if (!rootWasLocked) document.documentElement.classList.remove('ps-scroll-locked');
    };
  }, []);

  return (
    <div
      className="ps-indexing-blocker"
      style={getTenantThemeStyle(themeColor)}
    >
      <div
        ref={dialogRef}
        className="ps-indexing-blocker-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-indexing-title"
        aria-describedby="project-indexing-description"
        tabIndex={-1}
      >
        <span className="ps-indexing-spinner" aria-hidden="true">
          <LoaderCircle size={30} strokeWidth={2.25} />
        </span>
        <p className="ps-indexing-eyebrow">Preparing challenge</p>
        <h1 id="project-indexing-title">Preparing your challenge</h1>
        <p id="project-indexing-description">
          {projectName ? `${projectName} is` : 'This challenge is'} being prepared for candidates.
          Challenge settings and candidate invitations will unlock automatically when preparation finishes.
        </p>
        <span className="ps-indexing-status" role="status" aria-live="polite">
          Preparation in progress&hellip;
        </span>
      </div>
    </div>
  );
}
