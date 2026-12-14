import { create } from "zustand";
import type {
  SessionMode,
  SessionSummary,
  SessionWordResult,
  SoundId,
} from "@/types";

type SessionState = {
  sessionId: string | null;
  mode: SessionMode;
  soundId: SoundId | null;
  wordQueue: string[];
  index: number;
  results: SessionWordResult[];
  newBadgeIds: string[];
  startedAt: string | null;
  startSession: (params: {
    mode: SessionMode;
    wordQueue: string[];
    soundId?: SoundId;
  }) => void;
  recordWordResult: (result: SessionWordResult, newBadges?: string[]) => void;
  advanceQueue: () => { hasNext: boolean; nextWordId: string | null };
  getCurrentWordId: () => string | null;
  getSummary: () => SessionSummary;
  endSession: () => void;
};

export const useSessionStore = create<SessionState>((set, get) => ({
  sessionId: null,
  mode: "adaptive",
  soundId: null,
  wordQueue: [],
  index: 0,
  results: [],
  newBadgeIds: [],
  startedAt: null,

  startSession: ({ mode, wordQueue, soundId }) =>
    set({
      sessionId: `ses_${Date.now()}`,
      mode,
      soundId: soundId ?? null,
      wordQueue,
      index: 0,
      results: [],
      newBadgeIds: [],
      startedAt: new Date().toISOString(),
    }),

  recordWordResult: (result, newBadges = []) =>
    set((state) => ({
      results: [...state.results, result],
      newBadgeIds: Array.from(new Set([...state.newBadgeIds, ...newBadges])),
    })),

  advanceQueue: () => {
    const { index, wordQueue } = get();
    const nextIdx = index + 1;
    if (nextIdx < wordQueue.length) {
      set({ index: nextIdx });
      return { hasNext: true, nextWordId: wordQueue[nextIdx] };
    }
    return { hasNext: false, nextWordId: null };
  },

  getCurrentWordId: () => {
    const { wordQueue, index } = get();
    return wordQueue[index] ?? null;
  },

  getSummary: () => {
    const { results, newBadgeIds } = get();
    const totalWords = results.length;
    const scoreSum = results.reduce((acc, r) => acc + r.score, 0);
    const correctCount = results.filter((r) => r.label === "correct").length;
    const closeCount = results.filter((r) => r.label === "close").length;
    const tryAgainCount = results.filter((r) => r.label === "try_again").length;
    const pointsEarned = results.reduce((acc, r) => acc + r.pointsEarned, 0);

    const soundScores = new Map<SoundId, { sum: number; count: number }>();
    const failedWordIds: string[] = [];

    for (const r of results) {
      const prev = soundScores.get(r.targetSound) ?? { sum: 0, count: 0 };
      soundScores.set(r.targetSound, {
        sum: prev.sum + r.score,
        count: prev.count + 1,
      });
      if (r.label !== "correct" && !failedWordIds.includes(r.wordId)) {
        failedWordIds.push(r.wordId);
      }
    }

    let weakestSound: SoundId | null = null;
    let lowestAvg = Number.POSITIVE_INFINITY;
    for (const [sound, data] of soundScores.entries()) {
      const avg = data.sum / data.count;
      if (avg < lowestAvg) {
        lowestAvg = avg;
        weakestSound = sound;
      }
    }

    return {
      totalWords,
      averageScore: totalWords > 0 ? Math.round(scoreSum / totalWords) : 0,
      correctCount,
      closeCount,
      tryAgainCount,
      pointsEarned,
      weakestSound,
      failedWordIds,
      newBadgeIds,
    };
  },

  endSession: () =>
    set({
      sessionId: null,
      wordQueue: [],
      index: 0,
      results: [],
      newBadgeIds: [],
      startedAt: null,
    }),
}));
