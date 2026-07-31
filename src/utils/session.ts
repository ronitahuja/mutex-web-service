import type { User } from '../types';

export const ACCOUNT_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const CANDIDATE_SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const CANDIDATE_INVITATION_TOKEN_KEY = 'mutex-candidate-invitation-token';
const INVITATION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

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

/**
 * Keep the invitation only for the current browser tab. It lets an expired
 * candidate JWT return to the token-scoped OTP entry flow without persisting
 * the invitation bearer in long-lived local storage.
 */
export function rememberCandidateInvitation(invitationToken: string): void {
  if (
    typeof window === 'undefined'
    || !INVITATION_TOKEN_PATTERN.test(invitationToken)
  ) {
    return;
  }

  try {
    window.sessionStorage.setItem(
      CANDIDATE_INVITATION_TOKEN_KEY,
      invitationToken,
    );
  } catch {
    // Storage-restricted browsers can still use the invitation URL directly.
  }
}

export function getCandidateInvitationPath(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    const invitationToken = window.sessionStorage.getItem(
      CANDIDATE_INVITATION_TOKEN_KEY,
    );
    if (!invitationToken || !INVITATION_TOKEN_PATTERN.test(invitationToken)) {
      window.sessionStorage.removeItem(CANDIDATE_INVITATION_TOKEN_KEY);
      return null;
    }

    return `/interview/${encodeURIComponent(invitationToken)}`;
  } catch {
    return null;
  }
}
