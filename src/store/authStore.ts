import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string) => void;
  updateUser: (updates: Partial<User>) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      setAuth: (user, token) => {
        // Write to both places so the api.ts interceptor always finds it
        localStorage.setItem('mutex_token', token);
        set({ user, token, isAuthenticated: true });
      },

      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? ({ ...state.user, ...updates } as User) : null,
        })),

      logout: () => {
        // Clear both storage locations atomically
        localStorage.removeItem('mutex_token');
        set({ user: null, token: null, isAuthenticated: false });
      },
    }),
    {
      name: 'mutex-auth',                      // key in localStorage
      storage: createJSONStorage(() => localStorage),
      // Only persist what matters — keeps the blob small & predictable
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
      // Sync the direct 'mutex_token' key every time the store is rehydrated
      // (e.g. on page refresh)
      onRehydrateStorage: () => (state) => {
        if (state?.token) {
          localStorage.setItem('mutex_token', state.token);
        } else {
          localStorage.removeItem('mutex_token');
        }
      },
    }
  )
);
