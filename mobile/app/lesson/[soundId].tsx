import { router, useLocalSearchParams } from "expo-router";
import { Button } from "@/components/ui/Button";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";

export default function LessonScreen() {
  const { soundId } = useLocalSearchParams<{ soundId?: string | string[] }>();
  const resolvedSound = Array.isArray(soundId) ? soundId[0] : (soundId ?? "th");

  return (
    <PlaceholderScreen
      title={`Sound lesson: ${resolvedSound}`}
      description="Guided sound instructions and example words will be added later."
      showBack
    >
      {/* TODO(phase-2): Add sound-specific teaching content and word selection. */}
      <Button
        label="Practice a word"
        onPress={() => router.push("/practice/hello")}
      />
    </PlaceholderScreen>
  );
}
