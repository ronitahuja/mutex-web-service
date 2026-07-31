import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getRecruiterTenantLogoUrl,
  recruiterBrandingService,
  type TenantBranding,
} from '../services/recruiterBrandingService';
import { useAuthStore } from '../store/authStore';
import {
  DEFAULT_TENANT_THEME_COLOR,
  normalizeTenantThemeColor,
} from '../utils/tenantTheme';

export function useRecruiterBranding() {
  const user = useAuthStore(state => state.user);
  const updateUser = useAuthStore(state => state.updateUser);
  const recruiter = user?.role === 'RECRUITER' ? user : null;
  const [branding, setBranding] = useState<TenantBranding>({
    companyName: recruiter?.companyName || '',
    companyLogoKey: recruiter?.companyLogoKey,
    themeColor: normalizeTenantThemeColor(recruiter?.themeColor),
  });

  const applyBranding = useCallback((next: TenantBranding) => {
    const normalized = {
      ...next,
      themeColor: normalizeTenantThemeColor(next.themeColor),
    };
    setBranding(normalized);
    updateUser({
      companyName: normalized.companyName,
      companyLogoKey: normalized.companyLogoKey,
      themeColor: normalized.themeColor,
    });
    return normalized;
  }, [updateUser]);

  useEffect(() => {
    let cancelled = false;
    recruiterBrandingService.get()
      .then(next => {
        if (!cancelled) applyBranding(next);
      })
      .catch(() => {
        // Login/profile data remains a safe visual fallback if refresh fails.
      });
    return () => {
      cancelled = true;
    };
  }, [applyBranding]);

  const themeColor = branding.themeColor
    || DEFAULT_TENANT_THEME_COLOR;
  const companyName = branding.companyName.trim() || 'Organization';
  const logoUrl = useMemo(
    () => getRecruiterTenantLogoUrl(
      branding.companyLogoKey,
      branding.updatedAt,
    ),
    [branding.companyLogoKey, branding.updatedAt],
  );

  return {
    branding: {
      ...branding,
      companyName,
      themeColor,
    },
    logoUrl,
  };
}
