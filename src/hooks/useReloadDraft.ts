import {
  useCallback,
  useEffect,
} from 'react';

type ReloadDraftEnvelope<T> = {
  version: 1;
  savedAt: string;
  value: T;
};

type ReloadDraftOptions = {
  enabled?: boolean;
  debounceMs?: number;
  maxAgeMs?: number;
};

const DEFAULT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export function readReloadDraft<T>(
  key: string | null,
  fallback: T,
  maxAgeMs = DEFAULT_MAX_AGE_MS,
): T {
  if (!key || typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const envelope = JSON.parse(raw) as ReloadDraftEnvelope<T>;
    const savedAt = Date.parse(envelope.savedAt);
    if (
      envelope.version !== 1
      || !Number.isFinite(savedAt)
      || Date.now() - savedAt > maxAgeMs
    ) {
      clearReloadDraft(key);
      return fallback;
    }
    return envelope.value ?? fallback;
  } catch {
    clearReloadDraft(key);
    return fallback;
  }
}

export function clearReloadDraft(key: string | null) {
  if (!key || typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Browser storage can be unavailable in hardened/private contexts.
  }
}

export function useReloadDraft<T>(
  key: string | null,
  value: T,
  {
    enabled = true,
    debounceMs = 250,
    maxAgeMs = DEFAULT_MAX_AGE_MS,
  }: ReloadDraftOptions = {},
) {
  useEffect(() => {
    if (!key || !enabled || typeof window === 'undefined') return undefined;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          key,
          JSON.stringify({
            version: 1,
            savedAt: new Date().toISOString(),
            value,
          } satisfies ReloadDraftEnvelope<T>),
        );
      } catch {
        // Draft persistence is best-effort; the form remains usable.
      }
    }, debounceMs);
    return () => window.clearTimeout(timer);
  }, [debounceMs, enabled, key, maxAgeMs, value]);

  return useCallback(() => clearReloadDraft(key), [key]);
}
