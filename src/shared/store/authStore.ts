/**
 * ***********************************************************************************
 * VERSION     DATE          AUTHOR    DESCRIPTION
 * v1.1.0      2026-02-17    Azim      Initial creation of auth store using Zustand
 * ***********************************************************************************
 */

// src/shared/store/authStore.ts
import { create } from "zustand";
import { User } from "../../modules/auth/models/User";
import { AuthRepository } from "../../modules/auth/repositories/AuthRepository";

interface AuthStore {
  user: User | null;
  loading: boolean;
  error: string | null;

  // Actions
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  logout: () => Promise<void>;
}

/**
 * Global authentication state using Zustand
 */
export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  loading: true,
  error: null,

  setUser: (user) => set({ user, loading: false }),

  setLoading: (loading) => set({ loading }),

  setError: (error) => set({ error, loading: false }),

  clearError: () => set({ error: null }),

  logout: async () => {
    try {
      set({ loading: true, error: null });
      await AuthRepository.logout();
      set({ user: null, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },
}));

// Initialize auth state listener
AuthRepository.onAuthStateChanged((user) => {
  console.log("🔐 [AUTH] Auth state changed:", { 
    uid: user?.uid, 
    email: user?.email,
    displayName: user?.displayName 
  });
  useAuthStore.getState().setUser(user);
});
