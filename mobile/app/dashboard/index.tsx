import { router } from "expo-router";
import { Button } from "@/components/ui/Button";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";

export default function DashboardScreen() {
  return (
    <PlaceholderScreen
      title="Family dashboard"
      description="Parent and therapist tools will be available here."
      showBack
    >
      {/* TODO(phase-2): Add role-based dashboard data and controls. */}
      <Button
        label="Sound overview"
        onPress={() => router.push("/dashboard/sounds")}
      />
    </PlaceholderScreen>
  );
}
