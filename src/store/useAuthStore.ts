import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { User } from '../types/api.types';

const TOKEN_KEY = 'memereels_jwt';

interface AuthState {
  user: User | null;
  token: string | null;
  isHydrated: boolean;
  authModalOpen: boolean;
  pendingAction: (() => void) | null;
  hydrate: () => Promise<void>;
  setSession: (user: User, token: string) => Promise<void>;
  updateUser: (user: User) => void;
  logout: () => Promise<void>;
  setAuthModalOpen: (open: boolean) => void;
  requireAuth: (action: () => void) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isHydrated: false,
  authModalOpen: false,
  pendingAction: null,

  hydrate: async () => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    set({ token, isHydrated: true });
  },

  setSession: async (user, token) => {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    const pending = get().pendingAction;
    set({ user, token, authModalOpen: false, pendingAction: null });
    if (pending) setTimeout(pending, 120);
  },

  updateUser: (user) => set({ user }),

  logout: async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    set({ user: null, token: null });
  },

  setAuthModalOpen: (open) =>
    set({ authModalOpen: open, ...(open ? {} : { pendingAction: null }) }),

  requireAuth: (action) => {
    if (get().user) {
      action();
    } else {
      set({ pendingAction: action, authModalOpen: true });
    }
  },
}));