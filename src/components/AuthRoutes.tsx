import { useEffect, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { KeyRound, Mail } from 'lucide-react';
import type { User } from '../types';
import { useAdminStore } from '../store/adminAuthStore';
import { useAuthStore } from '../store/authStore';
import {
  accountHomePath,
  getCandidateInvitationPath,
  isSessionActive,
} from '../utils/session';
import { BrandLogo } from './BrandLogo';
import api from '../services/api';

const MAX_TIMEOUT_MS = 2_147_000_000;

interface AccountProtectedRouteProps {
  allowedRoles: User['role'][];
  unauthenticatedTo: string;
  children: ReactNode;
}

export function AccountProtectedRoute({
  allowedRoles,
  unauthenticatedTo,
  children,
}: AccountProtectedRouteProps) {
  const { user, token, expiresAt, isAuthenticated } = useAuthStore();
  const active = isSessionActive(isAuthenticated, token, expiresAt);

  if (!active || !user) {
    return <Navigate to={unauthenticatedTo} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={accountHomePath(user.role) || '/'} replace />;
  }

  return <>{children}</>;
}

export function CandidateProtectedRoute({ children }: { children: ReactNode }) {
  const { user, token, expiresAt, isAuthenticated } = useAuthStore();
  const active = isSessionActive(isAuthenticated, token, expiresAt);
  const invitationPath = getCandidateInvitationPath();

  if (active && user?.role === 'CANDIDATE') {
    if (invitationPath) {
      return <Navigate to={invitationPath} replace />;
    }
    return <>{children}</>;
  }

  if (!active && invitationPath) {
    return <Navigate to={invitationPath} replace />;
  }

  const anotherAccountIsActive = active && Boolean(user);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-lg items-center">
        <section className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-5 sm:px-8">
            <div className="h-8 w-8 overflow-hidden rounded-lg">
              <BrandLogo />
            </div>
          </div>
          <div className="px-6 py-8 text-center sm:px-8 sm:py-10">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600">
              <KeyRound aria-hidden="true" className="h-7 w-7" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-950">
              Candidate verification required
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">
              {anotherAccountIsActive
                ? 'This browser is signed in with a different account. Open the secure interview invitation from the candidate email in a private window.'
                : 'This workspace address cannot verify your identity by itself. Open the secure interview invitation from your email, then select Start test and verify the OTP.'}
            </p>
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left">
              <div className="flex items-start gap-3">
                <Mail aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
                <p className="text-sm leading-5 text-slate-600">
                  Use the link beginning with <strong className="font-semibold text-slate-800">/interview/</strong> from
                  the invitation email. You will return to this workspace after verification.
                </p>
              </div>
            </div>
            <a
              href="/"
              className="mt-7 inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2"
            >
              Return to Mutex
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}

export function AccountPublicOnlyRoute({ children }: { children: ReactNode }) {
  const { user, token, expiresAt, isAuthenticated } = useAuthStore();
  const home = user && isSessionActive(isAuthenticated, token, expiresAt)
    ? accountHomePath(user.role)
    : null;

  return home ? <Navigate to={home} replace /> : <>{children}</>;
}

export function AdminPublicOnlyRoute({ children }: { children: ReactNode }) {
  const { token, expiresAt, isAuthenticated } = useAdminStore();

  return isSessionActive(isAuthenticated, token, expiresAt)
    ? <Navigate to="/admin" replace />
    : <>{children}</>;
}

function scheduleExpiry(expiresAt: number | null, onExpire: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const schedule = () => {
    if (!expiresAt) return;
    const remaining = expiresAt - Date.now();
    if (remaining <= 0) {
      onExpire();
      return;
    }
    timer = setTimeout(schedule, Math.min(remaining, MAX_TIMEOUT_MS));
  };

  schedule();
  return () => {
    if (timer) clearTimeout(timer);
  };
}

export function SessionLifecycle() {
  const accountExpiresAt = useAuthStore(state => state.expiresAt);
  const accountAuthenticated = useAuthStore(
    state => state.isAuthenticated,
  );
  const logout = useAuthStore(state => state.logout);
  const adminExpiresAt = useAdminStore(state => state.expiresAt);
  const adminLogout = useAdminStore(state => state.adminLogout);

  useEffect(
    () => scheduleExpiry(accountExpiresAt, logout),
    [accountExpiresAt, logout],
  );

  useEffect(() => {
    if (!accountAuthenticated) return;

    let stopped = false;
    const validate = () => {
      if (!stopped && document.visibilityState === 'visible') {
        void api.get('/api/auth/session').catch(() => {
          // The shared response interceptor owns forced tenant logout.
        });
      }
    };

    validate();
    const interval = window.setInterval(validate, 20_000);
    window.addEventListener('focus', validate);
    return () => {
      stopped = true;
      window.clearInterval(interval);
      window.removeEventListener('focus', validate);
    };
  }, [accountAuthenticated]);

  useEffect(
    () => scheduleExpiry(adminExpiresAt, adminLogout),
    [adminExpiresAt, adminLogout],
  );

  return null;
}
