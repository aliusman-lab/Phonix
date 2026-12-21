import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
} from "firebase/firestore";
import { auth, db } from "@/services/firebase";
import {
  loadCachedUserProfile,
  saveCachedUserProfile,
} from "@/services/storage";
import type { UserProfile, UserRole } from "@/types";

const ALLOWED_ROLES: readonly UserRole[] = ["learner", "parent", "therapist"];

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  "auth/wrong-password": "Incorrect password. Please try again.",
  "auth/invalid-credential":
    "Incorrect email or password. Please check your details and try again.",
  "auth/user-not-found": "No account found with that email address.",
  "auth/email-already-in-use":
    "An account with this email already exists. Try logging in instead.",
  "auth/weak-password":
    "Password is too weak. Please choose at least 6 characters.",
  "auth/invalid-email": "Please enter a valid email address.",
  "auth/network-request-failed":
    "Network error. Check your internet connection and try again.",
  "auth/too-many-requests":
    "Too many attempts. Please wait a moment before trying again.",
  "auth/user-disabled":
    "This account has been disabled. Please contact support.",
};

export function mapAuthError(error: unknown): string {
  if (error instanceof FirebaseError) {
    return (
      AUTH_ERROR_MESSAGES[error.code] ??
      "Could not complete authentication. Please try again."
    );
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "string"
  ) {
    const code = (error as { code: string }).code;
    return (
      AUTH_ERROR_MESSAGES[code] ??
      "Could not complete authentication. Please try again."
    );
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

function isUserRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" &&
    ALLOWED_ROLES.includes(value as UserRole)
  );
}

function parseTimestampString(value: unknown): string | null {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === "string") {
    return value;
  }
  return null;
}

function parseBadgesMap(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  const result: Record<string, string> = {};
  for (const [key, rawVal] of Object.entries(value as Record<string, unknown>)) {
    const parsed = parseTimestampString(rawVal);
    if (parsed) {
      result[key] = parsed;
    }
  }
  return result;
}

export function parseProfileData(
  uid: string,
  data: Record<string, unknown>,
): UserProfile | null {
  const name = typeof data.name === "string" ? data.name : "";
  const email = typeof data.email === "string" ? data.email : "";
  const role = isUserRole(data.role) ? data.role : null;

  if (!role) {
    return null;
  }

  const streak = typeof data.streak === "number" ? data.streak : 0;
  const bestStreak =
    typeof data.bestStreak === "number" ? data.bestStreak : streak;

  return {
    uid: typeof data.uid === "string" ? data.uid : uid,
    name,
    email,
    role,
    level: typeof data.level === "number" ? data.level : 1,
    points: typeof data.points === "number" ? data.points : 0,
    streak,
    bestStreak,
    lastPracticeDate:
      typeof data.lastPracticeDate === "string" ? data.lastPracticeDate : null,
    dailyGoal: typeof data.dailyGoal === "number" ? data.dailyGoal : 10,
    badges: parseBadgesMap(data.badges),
    createdAt: parseTimestampString(data.createdAt),
    activeInviteCode:
      typeof data.activeInviteCode === "string" ? data.activeInviteCode : null,
    inviteCodeExpiresAt:
      typeof data.inviteCodeExpiresAt === "string"
        ? data.inviteCodeExpiresAt
        : null,
    twisterPoints:
      typeof data.twisterPoints === "number" ? data.twisterPoints : 0,
    twisterCount:
      typeof data.twisterCount === "number" ? data.twisterCount : 0,
  };
}

export async function fetchUserProfile(
  uid: string,
): Promise<UserProfile | null> {
  try {
    const snapshot = await getDoc(doc(db, "users", uid));
    if (!snapshot.exists()) {
      return await loadCachedUserProfile(uid);
    }

    const parsed = parseProfileData(
      uid,
      snapshot.data() as Record<string, unknown>,
    );
    if (parsed) {
      await saveCachedUserProfile(uid, parsed);
    }
    return parsed;
  } catch (error) {
    const cached = await loadCachedUserProfile(uid);
    if (cached) {
      return cached;
    }
    throw error;
  }
}

export function subscribeUserProfile(
  uid: string,
  onProfile: (profile: UserProfile | null) => void,
  onError?: (error: Error) => void,
): () => void {
  let active = true;

  void loadCachedUserProfile(uid).then((cached) => {
    if (active && cached) {
      onProfile(cached);
    }
  });

  const unsubscribe = onSnapshot(
    doc(db, "users", uid),
    (snapshot) => {
      if (!active) return;
      if (!snapshot.exists()) {
        onProfile(null);
        return;
      }
      const parsed = parseProfileData(
        uid,
        snapshot.data() as Record<string, unknown>,
      );
      if (parsed) {
        void saveCachedUserProfile(uid, parsed);
      }
      onProfile(parsed);
    },
    (err) => {
      if (!active) return;
      onError?.(err);
    },
  );

  return () => {
    active = false;
    unsubscribe();
  };
}

async function writeProfileWithRetry(
  uid: string,
  name: string,
  email: string,
  role: UserRole,
): Promise<UserProfile> {
  const userRef = doc(db, "users", uid);
  const payload = {
    uid,
    name,
    email,
    role,
    level: 1,
    points: 0,
    streak: 0,
    bestStreak: 0,
    lastPracticeDate: null,
    dailyGoal: 10,
    badges: {},
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(userRef, payload);
  } catch {
    // Retry once for transient network or Firestore errors before rolling back.
    await setDoc(userRef, payload);
  }

  const profile: UserProfile = {
    uid,
    name,
    email,
    role,
    level: 1,
    points: 0,
    streak: 0,
    bestStreak: 0,
    lastPracticeDate: null,
    dailyGoal: 10,
    badges: {},
    createdAt: new Date().toISOString(),
    activeInviteCode: null,
    inviteCodeExpiresAt: null,
  };
  await saveCachedUserProfile(uid, profile);
  return profile;
}

export async function signUp(
  name: string,
  email: string,
  password: string,
  role: UserRole,
): Promise<{ user: User; profile: UserProfile }> {
  const trimmedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  let credential;
  try {
    credential = await createUserWithEmailAndPassword(
      auth,
      normalizedEmail,
      password,
    );
  } catch (error) {
    throw new Error(mapAuthError(error));
  }

  try {
    await updateProfile(credential.user, { displayName: trimmedName });
    const profile = await writeProfileWithRetry(
      credential.user.uid,
      trimmedName,
      normalizedEmail,
      role,
    );
    return { user: credential.user, profile };
  } catch {
    // Roll back the Auth account so no user is left without a Firestore profile.
    await deleteUser(credential.user).catch(() => undefined);
    throw new Error(
      "We could not save your profile right now. Please check your connection and try signing up again.",
    );
  }
}

export async function signIn(email: string, password: string): Promise<User> {
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      normalizedEmail,
      password,
    );
    return credential.user;
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
}

export async function signOutUser(): Promise<void> {
  try {
    await signOut(auth);
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
}

export async function sendResetEmail(email: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();

  try {
    await sendPasswordResetEmail(auth, normalizedEmail);
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
}
