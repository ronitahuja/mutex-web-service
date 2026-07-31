import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { User } from '../types';
import { createSessionExpiry, isSessionActive } from '../utils/session';
import { clearLlmCredentialDrafts } from '../utils/llmCredentialDrafts';

interface AuthState {
  user: User | null;
  token: string | null;
  expiresAt: number | null;
  candidateProjectId: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string, candidateProjectId?: string) => void;
  updateUser: (updates: Partial<User>) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      expiresAt: null,
      candidateProjectId: null,
      isAuthenticated: false,

      setAuth: (user, token, candidateProjectId) => {
        // Write to both places so the api.ts interceptor always finds it
        localStorage.setItem('mutex_token', token);
        set({
          user,
          token,
          expiresAt: createSessionExpiry(token, user.role),
          candidateProjectId: user.role === 'CANDIDATE'
            ? candidateProjectId ?? null
            : null,
          isAuthenticated: true,
        });
      },

      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? ({ ...state.user, ...updates } as User) : null,
        })),

      logout: () => {
        // Clear both storage locations atomically
        localStorage.removeItem('mutex_token');
        clearLlmCredentialDrafts();
        set({
          user: null,
          token: null,
          expiresAt: null,
          candidateProjectId: null,
          isAuthenticated: false,
        });
      },
    }),
    {
      name: 'mutex-auth',                      // key in localStorage
      storage: createJSONStorage(() => localStorage),
      // Only persist what matters — keeps the blob small & predictable
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        expiresAt: state.expiresAt,
        candidateProjectId: state.candidateProjectId,
        isAuthenticated: state.isAuthenticated,
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<AuthState>;
        if (!persisted.user || !persisted.token || !persisted.isAuthenticated) {
          return currentState;
        }

        const expiresAt = persisted.expiresAt
          ?? createSessionExpiry(persisted.token, persisted.user.role);
        if (!isSessionActive(true, persisted.token, expiresAt)) {
          localStorage.removeItem('mutex_token');
          localStorage.removeItem('mutex-auth');
          clearLlmCredentialDrafts();
          return currentState;
        }

        return {
          ...currentState,
          user: persisted.user,
          token: persisted.token,
          expiresAt,
          candidateProjectId: persisted.user.role === 'CANDIDATE'
            ? persisted.candidateProjectId ?? null
            : null,
          isAuthenticated: true,
        };
      },
      // Sync the direct 'mutex_token' key every time the store is rehydrated
      // (e.g. on page refresh)
      onRehydrateStorage: () => (state) => {
        if (state?.token && isSessionActive(
          state.isAuthenticated,
          state.token,
          state.expiresAt,
        )) {
          localStorage.setItem('mutex_token', state.token);
        } else {
          localStorage.removeItem('mutex_token');
          clearLlmCredentialDrafts();
        }
      },
    }
  )
);
