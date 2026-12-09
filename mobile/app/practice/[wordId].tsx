import { router, useLocalSearchParams } from "expo-router";
import { Button } from "@/components/ui/Button";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";

export default function PracticeScreen() {
  const { wordId } = useLocalSearchParams<{ wordId?: string | string[] }>();
  const resolvedWord = Array.isArray(wordId) ? wordId[0] : (wordId ?? "hello");

  return (
    <PlaceholderScreen
      title={`Practice: ${resolvedWord}`}
      description="Recording and pronunciation feedback will be added in a later phase."
      showBack
    >
      {/* TODO(phase-2): Add the practice flow; this button uses a demo attempt id. */}
      <Button
        label="View demo result"
        onPress={() => router.push("/result/demo-attempt")}
      />
    </PlaceholderScreen>
  );
}
