import type { User } from '../types';

export const ACCOUNT_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const CANDIDATE_SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export type SessionRole = User['role'] | 'ADMIN';

function decodeTokenExpiry(token: string): number | null {
  try {
    const payloadPart = token.split('.')[1];
    if (!payloadPart) return null;

    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const payload = JSON.parse(atob(padded)) as { exp?: unknown };

    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function createSessionExpiry(token: string, role: SessionRole): number {
  const clientTtl = role === 'CANDIDATE'
    ? CANDIDATE_SESSION_TTL_MS
    : ACCOUNT_SESSION_TTL_MS;
  const clientExpiry = Date.now() + clientTtl;
  const tokenExpiry = decodeTokenExpiry(token);

  return tokenExpiry ? Math.min(tokenExpiry, clientExpiry) : clientExpiry;
}

export function isSessionActive(
  isAuthenticated: boolean,
  token: string | null,
  expiresAt: number | null,
): boolean {
  return Boolean(
    isAuthenticated
    && token
    && expiresAt
    && expiresAt > Date.now(),
  );
}

export function accountHomePath(role?: User['role']): string | null {
  if (role === 'RECRUITER') return '/recruiter';
  if (role === 'TENANT_ADMIN') return '/tenant-admin';
  return null;
}
