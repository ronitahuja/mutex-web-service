import { normalizeTenantThemeColor } from './tenantTheme';

const CANDIDATE_COMPLETION_BRANDING_KEY =
  'mutex:candidate-completion-branding';

export interface CandidateCompletionBranding {
  companyName: string;
  companyLogoKey?: string;
  themeColor: string;
}

export function saveCandidateCompletionBranding(
  branding: CandidateCompletionBranding,
) {
  if (typeof window === 'undefined') return;

  try {
    window.sessionStorage.setItem(
      CANDIDATE_COMPLETION_BRANDING_KEY,
      JSON.stringify({
        companyName: branding.companyName.trim() || 'Organization',
        companyLogoKey: branding.companyLogoKey,
        themeColor: normalizeTenantThemeColor(branding.themeColor),
      }),
    );
  } catch {
    // Navigation state still provides branding in storage-restricted browsers.
  }
}

export function readCandidateCompletionBranding():
  CandidateCompletionBranding | null {
  if (typeof window === 'undefined') return null;

  try {
    const stored = window.sessionStorage.getItem(
      CANDIDATE_COMPLETION_BRANDING_KEY,
    );
    if (!stored) return null;

    const parsed = JSON.parse(stored) as Partial<
      CandidateCompletionBranding
    >;
    if (typeof parsed.companyName !== 'string') return null;

    return {
      companyName: parsed.companyName.trim() || 'Organization',
      companyLogoKey: typeof parsed.companyLogoKey === 'string'
        ? parsed.companyLogoKey
        : undefined,
      themeColor: normalizeTenantThemeColor(parsed.themeColor),
    };
  } catch {
    return null;
  }
}
