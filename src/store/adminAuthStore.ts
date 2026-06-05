import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AdminState {
  token: string | null;
  admin: { id: string; email: string; name: string } | null;
  isAuthenticated: boolean;
  setAdminAuth: (admin: { id: string; email: string; name: string }, token: string) => void;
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

      adminLogout: () =>
        set({ admin: null, token: null, isAuthenticated: false }),
    }),
    {
      name: 'mutex-admin-auth',
    }
  )
);
