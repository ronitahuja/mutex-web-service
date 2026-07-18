import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AdminState {
  token: string | null;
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
      admin: null,
      isAuthenticated: false,

      setAdminAuth: (admin, token) =>
        set({ admin, token, isAuthenticated: true }),

      updateAdminProfile: (updates) =>
        set((state) => ({
          admin: state.admin ? { ...state.admin, ...updates } : null,
        })),

      adminLogout: () =>
        set({ admin: null, token: null, isAuthenticated: false }),
    }),
    {
      name: 'mutex-admin-auth',
    }
  )
);
