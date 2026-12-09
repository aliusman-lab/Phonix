import { router } from "expo-router";
import { Button } from "@/components/ui/Button";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";

export default function DashboardSoundsScreen() {
  return (
    <PlaceholderScreen
      title="Sound overview"
      description="A learner's progress by target sound will appear here."
      showBack
    >
      {/* TODO(phase-2): Replace these examples with real learner sound progress. */}
      <Button
        label="Open TH lesson"
        onPress={() => router.push("/lesson/th")}
        variant="secondary"
      />
    </PlaceholderScreen>
  );
}
