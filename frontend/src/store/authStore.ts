import { create } from 'zustand';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
  setUser: (user: User) => void;
  setHydrated: (isHydrated: boolean) => void;
}

const storedToken = localStorage.getItem('cloudmart_token');

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: storedToken,
  isAuthenticated: !!storedToken,
  isHydrated: !storedToken,
  login: (user, token) => {
    localStorage.setItem('cloudmart_token', token);
    set({ user, token, isAuthenticated: true, isHydrated: true });
  },
  logout: () => {
    localStorage.removeItem('cloudmart_token');
    set({ user: null, token: null, isAuthenticated: false, isHydrated: true });
  },
  setUser: (user) => set({ user, isHydrated: true }),
  setHydrated: (isHydrated) => set({ isHydrated }),
}));
