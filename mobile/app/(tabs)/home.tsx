import { router } from "expo-router";
import { Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { useAuth } from "@/hooks/useAuth";

function getFirstName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) {
    return "there";
  }
  return trimmed.split(/\s+/)[0] ?? trimmed;
}

export default function HomeScreen() {
  const { user, profile } = useAuth();
  const rawName = profile?.name || user?.displayName || "";
  const firstName = getFirstName(rawName);
  const isSupervisorRole =
    profile?.role === "parent" || profile?.role === "therapist";

  return (
    <Screen>
      <View className="gap-2">
        <Text className="font-poppins-bold text-3xl text-ink">
          Hi, {firstName}
        </Text>
        <Text className="font-poppins text-base leading-6 text-muted">
          Your daily pronunciation practice will live here.
        </Text>
      </View>

      {isSupervisorRole ? (
        <Card variant="mint">
          {/* TODO(phase-8): Route parent and therapist roles to dedicated dashboard views. */}
          <Text className="font-poppins-semibold text-sm text-phonix-dark">
            Family &amp; therapist dashboard coming soon
          </Text>
          <Text className="mt-1 font-poppins text-sm leading-5 text-ink">
            For now, every role starts here so you can try the learner practice
            flow.
          </Text>
        </Card>
      ) : null}

      {/* TODO(phase-4): Replace the demo practice destination with assigned words. */}
      <Button
        label="Try a practice word"
        onPress={() => router.push("/practice/hello")}
      />
    </Screen>
  );
}
