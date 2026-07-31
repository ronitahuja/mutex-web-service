import { Building2, ShieldAlert } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { getTenantInactiveMessage } from '../../utils/tenantAccess';

export function TenantAccessUnavailable() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-lg items-center">
        <section
          className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          aria-labelledby="tenant-access-title"
        >
          <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5 sm:px-8">
            <div className="h-9 w-9 overflow-hidden rounded-lg">
              <BrandLogo />
            </div>
            <span className="text-sm font-semibold text-slate-800">
              Mutex
            </span>
          </div>

          <div className="px-6 py-8 text-center sm:px-8 sm:py-10">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-orange-600">
              <ShieldAlert aria-hidden="true" className="h-8 w-8" />
            </div>
            <h1
              id="tenant-access-title"
              className="text-2xl font-semibold tracking-tight text-slate-950"
            >
              Organization access deactivated
            </h1>
            <p
              className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600"
              role="alert"
            >
              {getTenantInactiveMessage()}
            </p>

            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-left">
              <div className="flex items-start gap-3">
                <Building2
                  aria-hidden="true"
                  className="mt-0.5 h-5 w-5 shrink-0 text-slate-500"
                />
                <p className="text-sm leading-6 text-slate-600">
                  Your session has been securely signed out. A tenant
                  administrator or recruiter cannot restore access; contact
                  the platform administrator responsible for your
                  organization.
                </p>
              </div>
            </div>

            <a
              href="/"
              className="mt-7 inline-flex min-h-12 items-center justify-center rounded-lg bg-orange-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
            >
              Return home
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
