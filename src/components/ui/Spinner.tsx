import React from 'react';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  color?: string;
  className?: string;
}

const sizeMap = {
  sm: 16,
  md: 24,
  lg: 36,
};

export const Spinner: React.FC<SpinnerProps> = ({ size = 'md', color = 'var(--color-primary)', className = '' }) => {
  const px = sizeMap[size];
  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`spin ${className}`}
      role="status"
      aria-label="Loading"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="31.4 62.8"
      />
    </svg>
  );
};

export const LoadingSkeleton: React.FC<{ height?: string; width?: string; className?: string }> = ({
  height = '16px',
  width = '100%',
  className = '',
}) => (
  <div
    className={`skeleton ${className}`}
    style={{ height, width }}
    aria-hidden="true"
  />
);
