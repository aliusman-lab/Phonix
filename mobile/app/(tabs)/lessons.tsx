import { router } from "expo-router";
import { Button } from "@/components/ui/Button";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";

export default function LessonsScreen() {
  return (
    <PlaceholderScreen
      title="Lessons"
      description="Sound lessons and guided word lists will appear here."
    >
      {/* TODO(phase-2): Replace the sample lesson with a real lesson catalogue. */}
      <Button
        label="Explore the TH sound"
        onPress={() => router.push("/lesson/th")}
      />
    </PlaceholderScreen>
  );
}