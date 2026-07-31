import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { getTenantLogoUrl } from '../../services/recruiterBrandingService';
import {
  readCandidateCompletionBranding,
  type CandidateCompletionBranding,
} from '../../utils/candidateCompletion';
import {
  getTenantThemeStyle,
  normalizeTenantThemeColor,
} from '../../utils/tenantTheme';

export default function CandidateCompletion() {
  const location = useLocation();
  const navigationState = location.state as Partial<
    CandidateCompletionBranding
  > | null;
  const navigationBranding =
    navigationState
    && typeof navigationState.companyName === 'string'
    && typeof navigationState.themeColor === 'string'
      ? {
          companyName: navigationState.companyName,
          companyLogoKey:
            typeof navigationState.companyLogoKey === 'string'
              ? navigationState.companyLogoKey
              : undefined,
          themeColor: navigationState.themeColor,
        }
      : null;
  const branding = navigationBranding
    || readCandidateCompletionBranding()
    || {
      companyName: 'Organization',
      themeColor: normalizeTenantThemeColor(),
    };
  const companyName = branding.companyName.trim() || 'Organization';
  const themeColor = normalizeTenantThemeColor(branding.themeColor);
  const logoUrl = getTenantLogoUrl(branding.companyLogoKey);
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <main
      className="min-h-screen px-4 py-8 sm:px-6"
      style={{
        ...getTenantThemeStyle(themeColor),
        background:
          'linear-gradient(180deg, var(--workspace-primary-container) 0%, #f8fafc 55%)',
      }}
    >
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-xl items-center">
        <section
          className="w-full overflow-hidden rounded-2xl bg-white shadow-lg"
          style={{ border: '1px solid var(--workspace-primary-outline)' }}
          aria-labelledby="candidate-completion-title"
        >
          <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5 sm:px-8">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-white">
              {logoUrl && !logoFailed ? (
                <img
                  src={logoUrl}
                  alt={`${companyName} logo`}
                  className="h-full w-full object-contain"
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <BrandLogo className="h-full w-full object-contain" />
              )}
            </div>
            <span className="text-base font-semibold text-slate-800">
              {companyName}
            </span>
          </div>

          <div className="px-6 py-10 text-center sm:px-10 sm:py-12">
            <div
              className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full"
              style={{
                color: 'var(--workspace-primary)',
                background: 'var(--workspace-primary-container)',
              }}
            >
              <CheckCircle2 aria-hidden="true" className="h-10 w-10" />
            </div>

            <h1
              id="candidate-completion-title"
              className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl"
            >
              Thank you for completing your test
            </h1>
            <p className="mx-auto mt-4 max-w-md text-base leading-7 text-slate-600">
              Your test has been submitted successfully. The recruiter will
              review your work and reach out to you about the next steps.
            </p>
            <p className="mt-6 text-sm font-medium text-slate-500">
              You&apos;re all done and may close this window.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
