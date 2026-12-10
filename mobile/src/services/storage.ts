import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ScoreLabel, SoundId } from "@/types";

const SAVE_RECORDINGS_KEY = "phonix:saveRecordings";
const PENDING_ATTEMPTS_KEY = "phonix:pendingAttempts";

export type QueuedAttempt = {
  localId: string;
  uid: string;
  wordId: string;
  word: string;
  targetSound: SoundId;
  score: number;
  label: ScoreLabel;
  mistakenPhonemes: string[];
  mock: boolean;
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
    return parsed as QueuedAttempt[];
  } catch {
    return [];
  }
}

export async function savePendingAttempts(
  attempts: QueuedAttempt[],
): Promise<void> {
  try {
    if (attempts.length === 0) {
      await AsyncStorage.removeItem(PENDING_ATTEMPTS_KEY);
    } else {
      await AsyncStorage.setItem(
        PENDING_ATTEMPTS_KEY,
        JSON.stringify(attempts),
      );
    }
  } catch {
    // Ignore storage write failures so UI flows are never blocked.
  }
}
