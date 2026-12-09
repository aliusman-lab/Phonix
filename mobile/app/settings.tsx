import { Text } from "react-native";
import { Card } from "@/components/ui/Card";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";
import { DISCLAIMER } from "@/constants/config";

export default function SettingsScreen() {
  return (
    <PlaceholderScreen
      title="Settings"
      description="Account preferences and app settings will be available here."
      showBack
    >
      {/* TODO(phase-2): Add settings controls once account preferences are defined. */}
      <Card variant="outline">
        <Text className="font-poppins text-xs leading-5 text-muted">
          {DISCLAIMER}
        </Text>
      </Card>
    </PlaceholderScreen>
  );
}
