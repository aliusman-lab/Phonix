import { router, useLocalSearchParams } from "expo-router";
import { Button } from "@/components/ui/Button";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";

export default function ResultScreen() {
  const { attemptId } = useLocalSearchParams<{ attemptId?: string | string[] }>();
  const resolvedAttempt = Array.isArray(attemptId)
    ? attemptId[0]
    : (attemptId ?? "demo-attempt");

  return (
    <PlaceholderScreen
      title="Practice result"
      description={`Demo attempt ${resolvedAttempt}: score feedback will appear here.`}
      showBack
    >
      {/* TODO(phase-2): Replace demo feedback with the scored attempt result. */}
      <Button
        label="Back to Home"
        onPress={() => router.replace("/(tabs)/home")}
      />
    </PlaceholderScreen>
  );
}
