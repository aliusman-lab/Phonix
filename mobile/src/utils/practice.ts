import type { SoundId, UserProgress, Word, WordLevel } from "@/types";
import { buildSession } from "@/utils/adaptive";
import { filterLocalWords, getAllLocalWords, getLocalWordById } from "@/utils/words";

export type PickNextWordFilters = {
  sound?: SoundId;
  level?: WordLevel;
  progress?: UserProgress | null;
  userLevel?: number;
};

export function pickNextWord(
  currentWordId?: string,
  filters?: PickNextWordFilters,
): Word {
  if (filters?.progress !== undefined && !filters.level) {
    const sessionIds = buildSession({
      mode: filters.sound ? "lesson" : "adaptive",
      soundId: filters.sound,
      progress: filters.progress,
      userLevel: filters.userLevel,
      size: 2,
    });
    const pickedId =
      sessionIds.find((id) => id !== currentWordId) ?? sessionIds[0];
    const pickedWord = pickedId ? getLocalWordById(pickedId) : undefined;
    if (pickedWord) {
      return pickedWord;
    }
  }

  const filtered = filters
    ? filterLocalWords({ sound: filters.sound, level: filters.level })
    : getAllLocalWords();
  const pool = filtered.length > 0 ? filtered : getAllLocalWords();

  const candidates =
    currentWordId && pool.length > 1
      ? pool.filter((item) => item.id !== currentWordId)
      : pool;

  const index = Math.floor(Math.random() * candidates.length);
  return candidates[index] ?? pool[0];
}
