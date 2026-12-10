import type { SoundId, Word, WordLevel } from "@/types";
import { filterLocalWords, getAllLocalWords } from "@/utils/words";

export type PickNextWordFilters = {
  sound?: SoundId;
  level?: WordLevel;
};

// TODO(phase-6): replace with adaptive selection based on learner weak sounds.
export function pickNextWord(
  currentWordId?: string,
  filters?: PickNextWordFilters,
): Word {
  const filtered = filters ? filterLocalWords(filters) : getAllLocalWords();
  const pool = filtered.length > 0 ? filtered : getAllLocalWords();

  const candidates =
    currentWordId && pool.length > 1
      ? pool.filter((item) => item.id !== currentWordId)
      : pool;

  const index = Math.floor(Math.random() * candidates.length);
  return candidates[index] ?? pool[0];
}
