import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createSessionExpiry, isSessionActive } from '../utils/session';

interface AdminState {
  token: string | null;
  expiresAt: number | null;
  admin: { id: string; email: string; name: string } | null;
  isAuthenticated: boolean;
  setAdminAuth: (admin: { id: string; email: string; name: string }, token: string) => void;
  updateAdminProfile: (updates: { email?: string; name?: string }) => void;
  adminLogout: () => void;
}

export const useAdminStore = create<AdminState>()(
  persist(
    (set) => ({
      token: null,
      expiresAt: null,
      admin: null,
      isAuthenticated: false,

      setAdminAuth: (admin, token) =>
        set({
          admin,
          token,
          expiresAt: createSessionExpiry(token, 'ADMIN'),
          isAuthenticated: true,
        }),

      updateAdminProfile: (updates) =>
        set((state) => ({
          admin: state.admin ? { ...state.admin, ...updates } : null,
        })),

      adminLogout: () =>
        set({
          admin: null,
          token: null,
          expiresAt: null,
          isAuthenticated: false,
        }),
    }),
    {
      name: 'mutex-admin-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        admin: state.admin,
        token: state.token,
        expiresAt: state.expiresAt,
        isAuthenticated: state.isAuthenticated,
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<AdminState>;
        if (!persisted.admin || !persisted.token || !persisted.isAuthenticated) {
          return currentState;
        }

        const expiresAt = persisted.expiresAt
          ?? createSessionExpiry(persisted.token, 'ADMIN');
        if (!isSessionActive(true, persisted.token, expiresAt)) {
          localStorage.removeItem('mutex-admin-auth');
          return currentState;
        }

        return {
          ...currentState,
          admin: persisted.admin,
          token: persisted.token,
          expiresAt,
          isAuthenticated: true,
        };
      },
    }
  )
);
