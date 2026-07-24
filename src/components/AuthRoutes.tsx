import { useEffect, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import type { User } from '../types';
import { useAdminStore } from '../store/adminAuthStore';
import { useAuthStore } from '../store/authStore';
import { accountHomePath, isSessionActive } from '../utils/session';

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
  const logout = useAuthStore(state => state.logout);
  const adminExpiresAt = useAdminStore(state => state.expiresAt);
  const adminLogout = useAdminStore(state => state.adminLogout);

  useEffect(
    () => scheduleExpiry(accountExpiresAt, logout),
    [accountExpiresAt, logout],
  );

  useEffect(
    () => scheduleExpiry(adminExpiresAt, adminLogout),
    [adminExpiresAt, adminLogout],
  );

  return null;
}
