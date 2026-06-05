import React from 'react';

type BadgeVariant = 'green' | 'yellow' | 'red' | 'gray' | 'blue' | 'teal' | 'orange';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const variantMap: Record<BadgeVariant, string> = {
  green: 'badge-green',
  yellow: 'badge-yellow',
  red: 'badge-red',
  gray: 'badge-gray',
  blue: 'badge-blue',
  teal: 'badge-teal',
  orange: 'badge-orange',
};

export const Badge: React.FC<BadgeProps> = ({ variant = 'gray', children, className = '' }) => {
  return (
    <span className={`badge ${variantMap[variant]} ${className}`}>
      {children}
    </span>
  );
};

export const DifficultyBadge: React.FC<{ difficulty: 'EASY' | 'MEDIUM' | 'HARD' }> = ({ difficulty }) => {
  const variantMap = {
    EASY: 'green' as BadgeVariant,
    MEDIUM: 'yellow' as BadgeVariant,
    HARD: 'red' as BadgeVariant,
  };
  return <Badge variant={variantMap[difficulty]}>{difficulty}</Badge>;
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const variantMap: Record<string, BadgeVariant> = {
    ACTIVE: 'green',
    SUBMITTED: 'blue',
    COMPLETED: 'teal',
    DRAFT: 'gray',
    ARCHIVED: 'gray',
  };
  return <Badge variant={variantMap[status] || 'gray'}>{status}</Badge>;
};
