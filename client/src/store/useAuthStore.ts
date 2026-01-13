import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type{ userData,AuthStore } from '@/types/types';


export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      login: (user:userData) => set({ user, isAuthenticated: true }),
      logout: () => set({ user: null, isAuthenticated: false }),
    }),
    {
      name: 'skillmatch-auth',
    }
  )
);
