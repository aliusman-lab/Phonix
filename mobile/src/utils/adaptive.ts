import type { SoundId, UserProgress, Word, WordLevel } from "@/types";
import { filterLocalWords, getAllLocalWords } from "@/utils/words";

const ALL_SOUNDS: readonly SoundId[] = [
  "th",
  "r",
  "s",
  "sh",
  "ch",
  "v",
  "w",
  "k",
  "g",
];

export type LevelUnlockStatus = {
  unlocked: boolean;
  reason: string;
};

export function isLevelUnlocked(
  sound: SoundId,
  level: WordLevel,
  progress: UserProgress | null,
  userLevel = 1,
): LevelUnlockStatus {
  if (level === "easy") {
    return { unlocked: true, reason: "Always available." };
  }

  const stats = progress?.sounds[sound];
  const attempts = stats?.attempts ?? 0;
  const weightedAccuracy =
    attempts > 0
      ? ((stats?.correct ?? 0) + 0.5 * (stats?.close ?? 0)) / attempts
      : 0;

  if (level === "medium") {
    const unlocked =
      userLevel >= 2 || (attempts >= 8 && weightedAccuracy >= 0.6);
    return {
      unlocked,
      reason: unlocked
        ? "Unlocked"
        : `Reach 60% accuracy on 8+ easy ${sound.toUpperCase()} words (or reach Level 2).`,
    };
  }

  const unlocked = attempts >= 15 && weightedAccuracy >= 0.75;
  return {
    unlocked,
    reason: unlocked
      ? "Unlocked"
      : `Reach 75% accuracy on 15+ ${sound.toUpperCase()} words.`,
  };
}

function getSoundWeight(sound: SoundId, progress: UserProgress | null): number {
  const stats = progress?.sounds[sound];
  if (!stats || stats.attempts < 5) {
    return 2;
  }
  const accuracy = stats.correct / stats.attempts;
  return Math.max(0.5, 1 + 3 * (1 - accuracy));
}

function pickWeightedIndex(weights: number[], randomFn: () => number): number {
  const total = weights.reduce((acc, w) => acc + w, 0);
  if (total <= 0) return 0;
  let roll = randomFn() * total;
  for (let i = 0; i < weights.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return i;
  }
  return weights.length - 1;
}

export type BuildSessionParams = {
  mode: "adaptive" | "lesson";
  soundId?: SoundId;
  focusSound?: SoundId | null;
  progress: UserProgress | null;
  userLevel?: number;
  size?: number;
  recentWordIds?: string[];
  randomFn?: () => number;
};

export function buildSession({
  mode,
  soundId,
  focusSound,
  progress,
  userLevel = 1,
  size = 10,
  recentWordIds = [],
  randomFn = Math.random,
}: BuildSessionParams): string[] {
  const excluded = new Set(recentWordIds.slice(-5));
  const allWords =
    mode === "lesson" && soundId
      ? filterLocalWords({ sound: soundId })
      : getAllLocalWords();

  const unlockedPool = allWords.filter(
    (w) => isLevelUnlocked(w.sound, w.level, progress, userLevel).unlocked,
  );
  const basePool = unlockedPool.length > 0 ? unlockedPool : allWords;

  let candidates = basePool.filter((w) => !excluded.has(w.id));
  if (candidates.length < size) {
    candidates = [...basePool];
  }

  const remaining: Word[] = [...candidates];
  const selectedIds: string[] = [];
  const targetSize = Math.min(size, remaining.length);

  while (selectedIds.length < targetSize && remaining.length > 0) {
    const weights = remaining.map((word) => {
      let weight =
        mode === "adaptive"
          ? getSoundWeight(word.sound, progress)
          : 1;
      if (mode === "adaptive" && focusSound && word.sound === focusSound) {
        weight *= 1.5;
      }
      const wordStats = progress?.words[word.id];
      if (wordStats && wordStats.lastLabel !== "correct") {
        weight *= 1.8;
      }
      return weight;
    });

    const chosenIdx = pickWeightedIndex(weights, randomFn);
    const chosen = remaining.splice(chosenIdx, 1)[0];
    if (chosen) {
      selectedIds.push(chosen.id);
    }
  }

  return selectedIds;
}

export { ALL_SOUNDS };
