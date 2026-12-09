import AsyncStorage from "@react-native-async-storage/async-storage";
import { onAuthStateChanged, type User } from "firebase/auth";
import { create } from "zustand";
import {
  fetchUserProfile,
  mapAuthError,
  sendResetEmail as sendResetEmailService,
  signIn as signInService,
  signOutUser as signOutService,
  signUp as signUpService,
} from "@/services/auth";
import { auth } from "@/services/firebase";
import type { UserProfile, UserRole } from "@/types";

const ONBOARDED_KEY = "phonix:hasOnboarded";

let authUnsubscribe: (() => void) | null = null;
let listenerRefCount = 0;

type AuthState = {
  user: User | null;
  profile: UserProfile | null;
  initializing: boolean;
  hasOnboarded: boolean | null;
  isSigningUp: boolean;
  error: string | null;
  startAuthListener: () => () => void;
  signUp: (
    name: string,
    email: string,
    password: string,
    role: UserRole,
  ) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  clearError: () => void;
};

async function loadOnboardingFlag(): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(ONBOARDED_KEY);
    return value === "true";
  } catch {
    return false;
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  initializing: true,
  hasOnboarded: null,
  isSigningUp: false,
  error: null,

  startAuthListener: () => {
    listenerRefCount += 1;

    if (!authUnsubscribe) {
      void loadOnboardingFlag().then((onboarded) => {
        set({ hasOnboarded: onboarded });
      });

      authUnsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (get().isSigningUp) {
          return;
        }

        if (!firebaseUser) {
          set({
            user: null,
            profile: null,
            initializing: false,
            error: null,
          });
          return;
        }

        try {
          const profile = await fetchUserProfile(firebaseUser.uid);
          if (get().isSigningUp) {
            return;
          }
          set({
            user: firebaseUser,
            profile,
            initializing: false,
            error: profile
              ? null
              : "Your profile could not be found. Please try again.",
          });
        } catch (err) {
          set({
            user: firebaseUser,
            profile: null,
            initializing: false,
            error: mapAuthError(err),
          });
        }
      });
    }

    return () => {
      listenerRefCount = Math.max(0, listenerRefCount - 1);
      if (listenerRefCount === 0 && authUnsubscribe) {
        authUnsubscribe();
        authUnsubscribe = null;
      }
    };
  },

  signUp: async (name, email, password, role) => {
    set({ isSigningUp: true, error: null });
    try {
      const { user, profile } = await signUpService(
        name,
        email,
        password,
        role,
      );
      set({
        user,
        profile,
        initializing: false,
        isSigningUp: false,
        error: null,
      });
    } catch (err) {
      const message = mapAuthError(err);
      set({ isSigningUp: false, error: message });
      throw new Error(message);
    }
  },

  signIn: async (email, password) => {
    set({ error: null });
    try {
      const signedInUser = await signInService(email, password);
      const profile = await fetchUserProfile(signedInUser.uid);
      set({
        user: signedInUser,
        profile,
        initializing: false,
        error: null,
      });
    } catch (err) {
      const message = mapAuthError(err);
      set({ error: message });
      throw new Error(message);
    }
  },

  logout: async () => {
    set({ error: null });
    try {
      await signOutService();
      set({ user: null, profile: null, error: null });
    } catch (err) {
      const message = mapAuthError(err);
      set({ error: message });
      throw new Error(message);
    }
  },

  sendResetEmail: async (email) => {
    set({ error: null });
    try {
      await sendResetEmailService(email);
    } catch (err) {
      const message = mapAuthError(err);
      set({ error: message });
      throw new Error(message);
    }
  },

  refreshProfile: async () => {
    const currentUser = get().user;
    if (!currentUser) {
      return;
    }
    try {
      const profile = await fetchUserProfile(currentUser.uid);
      set({
        profile,
        error: profile
          ? null
          : "Your profile could not be found. Please try again.",
      });
    } catch (err) {
      set({ error: mapAuthError(err) });
    }
  },

  completeOnboarding: async () => {
    try {
      await AsyncStorage.setItem(ONBOARDED_KEY, "true");
    } finally {
      set({ hasOnboarded: true });
    }
  },

  clearError: () => {
    set({ error: null });
  },
}));

export function useAuth() {
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const initializing = useAuthStore((state) => state.initializing);
  const hasOnboarded = useAuthStore((state) => state.hasOnboarded);
  const error = useAuthStore((state) => state.error);
  const signUp = useAuthStore((state) => state.signUp);
  const signIn = useAuthStore((state) => state.signIn);
  const logout = useAuthStore((state) => state.logout);
  const sendResetEmail = useAuthStore((state) => state.sendResetEmail);
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const completeOnboarding = useAuthStore((state) => state.completeOnboarding);
  const clearError = useAuthStore((state) => state.clearError);

  return {
    user,
    profile,
    initializing,
    hasOnboarded,
    isAuthenticated: Boolean(user),
    error,
    signUp,
    signIn,
    logout,
    sendResetEmail,
    refreshProfile,
    completeOnboarding,
    clearError,
  };
}
