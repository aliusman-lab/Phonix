import { create } from "zustand";
import type { ScoreResult, Word } from "@/types";

export type PracticeStatus =
  | "idle"
  | "recording"
  | "recorded"
  | "uploading"
  | "done"
  | "error";

type PracticeState = {
  currentWord: Word | null;
  recordingUri: string | null;
  status: PracticeStatus;
  lastResult: ScoreResult | null;
  lastAttemptId: string | null;
  lastPointsEarned: number;
  error: string | null;
  attemptSaveNotice: string | null;
  setWord: (word: Word | null) => void;
  setStatus: (status: PracticeStatus) => void;
  setRecordingUri: (uri: string | null) => void;
  setError: (error: string | null) => void;
  completeScoring: (attemptId: string, result: ScoreResult) => void;
  setLastPointsEarned: (points: number) => void;
  setAttemptSaveNotice: (notice: string | null) => void;
  moveToWord: (word: Word) => void;
  resetPractice: () => void;
};

export function createLocalAttemptId(): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `att_${Date.now()}_${randomPart}`;
}

export const usePracticeStore = create<PracticeState>((set) => ({
  currentWord: null,
  recordingUri: null,
  status: "idle",
  lastResult: null,
  lastAttemptId: null,
  lastPointsEarned: 0,
  error: null,
  attemptSaveNotice: null,

  setWord: (word) => set({ currentWord: word }),
  setStatus: (status) => set({ status }),
  setRecordingUri: (recordingUri) => set({ recordingUri }),
  setError: (error) => set({ error }),

  completeScoring: (attemptId, result) =>
    set({
      lastAttemptId: attemptId,
      lastResult: result,
      status: "done",
      error: null,
    }),

  setLastPointsEarned: (lastPointsEarned) => set({ lastPointsEarned }),
  setAttemptSaveNotice: (attemptSaveNotice) => set({ attemptSaveNotice }),

  moveToWord: (word) =>
    set({
      currentWord: word,
      recordingUri: null,
      status: "idle",
      lastResult: null,
      lastAttemptId: null,
      lastPointsEarned: 0,
      error: null,
      attemptSaveNotice: null,
    }),

  resetPractice: () =>
    set({
      recordingUri: null,
      status: "idle",
      lastResult: null,
      lastAttemptId: null,
      lastPointsEarned: 0,
      error: null,
      attemptSaveNotice: null,
    }),
}));
