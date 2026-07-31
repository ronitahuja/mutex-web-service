import type { CSSProperties } from 'react';

export type TenantThemeOption = {
  name: string;
  primary: string;
  primaryHover: string;
  primaryLight: string;
  primaryContainer: string;
  primaryContainerStrong: string;
  primaryOutline: string;
  primaryRgb: string;
};

export const TENANT_THEME_OPTIONS: readonly TenantThemeOption[] = [
  {
    name: 'Orange',
    primary: '#EA580C',
    primaryHover: '#C2410C',
    primaryLight: '#FB923C',
    primaryContainer: '#FFF7ED',
    primaryContainerStrong: '#FFEDD5',
    primaryOutline: '#FDBA74',
    primaryRgb: '234, 88, 12',
  },
  {
    name: 'Blue',
    primary: '#2563EB',
    primaryHover: '#1D4ED8',
    primaryLight: '#60A5FA',
    primaryContainer: '#EFF6FF',
    primaryContainerStrong: '#DBEAFE',
    primaryOutline: '#93C5FD',
    primaryRgb: '37, 99, 235',
  },
  {
    name: 'Indigo',
    primary: '#4F46E5',
    primaryHover: '#4338CA',
    primaryLight: '#818CF8',
    primaryContainer: '#EEF2FF',
    primaryContainerStrong: '#E0E7FF',
    primaryOutline: '#A5B4FC',
    primaryRgb: '79, 70, 229',
  },
  {
    name: 'Violet',
    primary: '#7C3AED',
    primaryHover: '#6D28D9',
    primaryLight: '#A78BFA',
    primaryContainer: '#F5F3FF',
    primaryContainerStrong: '#EDE9FE',
    primaryOutline: '#C4B5FD',
    primaryRgb: '124, 58, 237',
  },
  {
    name: 'Teal',
    primary: '#0F766E',
    primaryHover: '#115E59',
    primaryLight: '#2DD4BF',
    primaryContainer: '#F0FDFA',
    primaryContainerStrong: '#CCFBF1',
    primaryOutline: '#5EEAD4',
    primaryRgb: '15, 118, 110',
  },
  {
    name: 'Rose',
    primary: '#E11D48',
    primaryHover: '#BE123C',
    primaryLight: '#FB7185',
    primaryContainer: '#FFF1F2',
    primaryContainerStrong: '#FFE4E6',
    primaryOutline: '#FDA4AF',
    primaryRgb: '225, 29, 72',
  },
] as const;

export const DEFAULT_TENANT_THEME_COLOR =
  TENANT_THEME_OPTIONS[0].primary;

export function normalizeTenantThemeColor(
  themeColor?: string,
): string {
  const normalized = themeColor?.trim().toUpperCase();
  return TENANT_THEME_OPTIONS.some(
    option => option.primary === normalized,
  )
    ? normalized!
    : DEFAULT_TENANT_THEME_COLOR;
}

export function getTenantTheme(
  themeColor?: string,
): TenantThemeOption {
  const normalized = normalizeTenantThemeColor(themeColor);
  return TENANT_THEME_OPTIONS.find(
    option => option.primary === normalized,
  ) ?? TENANT_THEME_OPTIONS[0];
}

type TenantThemeStyle = CSSProperties & Record<
  `--workspace-${string}`,
  string
>;

export function getTenantThemeStyle(
  themeColor?: string,
): TenantThemeStyle {
  const theme = getTenantTheme(themeColor);
  return {
    '--workspace-primary': theme.primary,
    '--workspace-primary-hover': theme.primaryHover,
    '--workspace-primary-light': theme.primaryLight,
    '--workspace-primary-container': theme.primaryContainer,
    '--workspace-primary-container-strong':
      theme.primaryContainerStrong,
    '--workspace-primary-outline': theme.primaryOutline,
    '--workspace-primary-rgb': theme.primaryRgb,
  };
}
