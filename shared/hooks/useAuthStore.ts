/**
 * Authentication Store
 * Manages auth state with Zustand
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { User } from '@supabase/supabase-js';
import type { PhoneNumber } from '@/core/value-objects/common';
import { authService } from '@/infrastructure/api/auth-service';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
}

interface AuthActions {
  sendOTP: (phoneNumber: PhoneNumber) => Promise<void>;
  verifyOTP: (phoneNumber: PhoneNumber, code: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  initialize: () => Promise<void>;
  clearError: () => void;
}

type AuthStore = AuthState & AuthActions;

export const useAuthStore = create<AuthStore>()(
  immer((set) => ({
    // Initial state
    user: null,
    isLoading: false,
    isAuthenticated: false,
    error: null,

    // Actions
    sendOTP: async (phoneNumber) => {
      set((state) => {
        state.isLoading = true;
        state.error = null;
      });

      try {
        await authService.sendOTP(phoneNumber);
        set((state) => {
          state.isLoading = false;
        });
      } catch (error) {
        set((state) => {
          state.isLoading = false;
          state.error = error instanceof Error ? error.message : 'Failed to send OTP';
        });
      }
    },

    verifyOTP: async (phoneNumber, code) => {
      set((state) => {
        state.isLoading = true;
        state.error = null;
      });

      try {
        const success = await authService.verifyOTP(phoneNumber, code);

        if (success) {
          const user = await authService.getCurrentUser();
          set((state) => {
            state.user = user;
            state.isAuthenticated = Boolean(user);
            state.isLoading = false;
          });
        } else {
          set((state) => {
            state.isLoading = false;
            state.error = 'Invalid OTP code';
          });
        }

        return success;
      } catch (error) {
        set((state) => {
          state.isLoading = false;
          state.error = error instanceof Error ? error.message : 'Verification failed';
        });
        return false;
      }
    },

    signOut: async () => {
      await authService.signOut();
      set((state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.error = null;
      });
    },

    initialize: async () => {
      const user = await authService.getCurrentUser();
      set((state) => {
        state.user = user;
        state.isAuthenticated = Boolean(user);
      });
    },

    clearError: () => {
      set((state) => {
        state.error = null;
      });
    },
  }))
);
