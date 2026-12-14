import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  RecentAttemptRecord,
  ScoreLabel,
  SoundId,
  UserProfile,
  UserProgress,
} from "@/types";

const SAVE_RECORDINGS_KEY = "phonix:saveRecordings";
const PENDING_ATTEMPTS_KEY = "phonix:pendingAttempts";
const PROGRESS_CACHE_PREFIX = "phonix:progress:";
const USER_PROFILE_CACHE_PREFIX = "phonix:userProfile:";
const RECENT_ATTEMPTS_CACHE_PREFIX = "phonix:recentAttempts:";

export type QueuedAttempt = {
  attemptId: string;
  localId: string;
  uid: string;
  wordId: string;
  word: string;
  targetSound: SoundId;
  score: number;
  label: ScoreLabel;
  mistakenPhonemes: string[];
  mock: boolean;
  localDate: string;
  sessionSummary?: {
    correctCount: number;
    closeCount: number;
    tryAgainCount: number;
    totalAttempts: number;
  };
  queuedAt: string;
};

export async function getSaveRecordingsPreference(): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(SAVE_RECORDINGS_KEY);
    return value === "true";
  } catch {
    return false;
  }
}

export async function setSaveRecordingsPreference(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(SAVE_RECORDINGS_KEY, enabled ? "true" : "false");
}

export async function loadPendingAttempts(): Promise<QueuedAttempt[]> {
  try {
    const raw = await AsyncStorage.getItem(PENDING_ATTEMPTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => {
      const record = item as Partial<QueuedAttempt>;
      const fallbackId = record.attemptId || record.localId || "";
      const fallbackDate =
        record.localDate ||
        (typeof record.queuedAt === "string"
          ? record.queuedAt.slice(0, 10)
          : new Date().toISOString().slice(0, 10));
      return {
        attemptId: fallbackId,
        localId: record.localId || fallbackId,
        uid: record.uid || "",
        wordId: record.wordId || "",
        word: record.word || "",
        targetSound: (record.targetSound || "th") as SoundId,
        score: typeof record.score === "number" ? record.score : 0,
        label: (record.label || "try_again") as ScoreLabel,
        mistakenPhonemes: Array.isArray(record.mistakenPhonemes)
          ? record.mistakenPhonemes
          : [],
        mock: Boolean(record.mock),
        localDate: fallbackDate,
        sessionSummary: record.sessionSummary,
        queuedAt: record.queuedAt || new Date().toISOString(),
      };
    });
  } catch {
    return [];
  }
}

export async function savePendingAttempts(
  attempts: QueuedAttempt[],
): Promise<void> {
  if (attempts.length === 0) {
    await AsyncStorage.removeItem(PENDING_ATTEMPTS_KEY);
  } else {
    await AsyncStorage.setItem(
      PENDING_ATTEMPTS_KEY,
      JSON.stringify(attempts),
    );
  }
}

export async function loadCachedProgress(
  uid: string,
): Promise<UserProgress | null> {
  try {
    const raw = await AsyncStorage.getItem(`${PROGRESS_CACHE_PREFIX}${uid}`);
    if (!raw) return null;
    return JSON.parse(raw) as UserProgress;
  } catch {
    return null;
  }
}

export async function saveCachedProgress(
  uid: string,
  progress: UserProgress,
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      `${PROGRESS_CACHE_PREFIX}${uid}`,
      JSON.stringify(progress),
    );
  } catch {
    // Ignore storage write failures.
  }
}

export async function loadCachedUserProfile(
  uid: string,
): Promise<UserProfile | null> {
  try {
    const raw = await AsyncStorage.getItem(`${USER_PROFILE_CACHE_PREFIX}${uid}`);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export async function saveCachedUserProfile(
  uid: string,
  profile: UserProfile,
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      `${USER_PROFILE_CACHE_PREFIX}${uid}`,
      JSON.stringify(profile),
    );
  } catch {
    // Ignore storage write failures.
  }
}

export async function loadCachedRecentAttempts(
  uid: string,
): Promise<RecentAttemptRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(
      `${RECENT_ATTEMPTS_CACHE_PREFIX}${uid}`,
    );
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RecentAttemptRecord[]) : [];
  } catch {
    return [];
  }
}

export async function saveCachedRecentAttempts(
  uid: string,
  attempts: RecentAttemptRecord[],
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      `${RECENT_ATTEMPTS_CACHE_PREFIX}${uid}`,
      JSON.stringify(attempts.slice(0, 20)),
    );
  } catch {
    // Ignore storage write failures.
  }
}
