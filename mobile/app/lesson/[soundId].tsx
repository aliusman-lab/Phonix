import { router, useLocalSearchParams } from "expo-router";
import { Button } from "@/components/ui/Button";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";
import type { SoundId } from "@/types";
import { pickNextWord } from "@/utils/practice";

const VALID_SOUNDS: readonly SoundId[] = [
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

export default function LessonScreen() {
  const { soundId } = useLocalSearchParams<{ soundId?: string | string[] }>();
  const rawSound = Array.isArray(soundId) ? soundId[0] : (soundId ?? "th");
  const resolvedSound = VALID_SOUNDS.includes(rawSound as SoundId)
    ? (rawSound as SoundId)
    : "th";

  function handlePracticeSound() {
    const word = pickNextWord(undefined, { sound: resolvedSound });
    router.push(`/practice/${word.id}`);
  }

  return (
    <PlaceholderScreen
      title={`Sound lesson: ${resolvedSound.toUpperCase()}`}
      description="Guided sound instructions and example words will be added in a later phase."
      showBack
    >
      {/* TODO(phase-6): Add sound-specific teaching content and word list. */}
      <Button label="Practice a word" onPress={handlePracticeSound} />
    </PlaceholderScreen>
  );
}
