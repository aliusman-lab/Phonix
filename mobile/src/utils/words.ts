import wordsJson from "@/data/words.json";
import type { SoundId, Word, WordLevel } from "@/types";

const wordsCatalog = wordsJson as Word[];

export function getAllLocalWords(): Word[] {
  return wordsCatalog;
}

export function filterLocalWords(params?: {
  sound?: SoundId;
  level?: WordLevel;
}): Word[] {
  const sound = params?.sound;
  const level = params?.level;

  return wordsCatalog.filter(
    (entry) =>
      (sound === undefined || entry.sound === sound) &&
      (level === undefined || entry.level === level),
  );
}

export function getLocalWordById(wordId: string): Word | undefined {
  return wordsCatalog.find((entry) => entry.id === wordId);
}
