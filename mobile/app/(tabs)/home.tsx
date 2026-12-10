import { router } from "expo-router";
import { Mic } from "lucide-react-native";
import { Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/colors";
import { useAuth } from "@/hooks/useAuth";
import { pickNextWord } from "@/utils/practice";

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

  function handleStartPractice() {
    const word = pickNextWord();
    router.push(`/practice/${word.id}`);
  }

  return (
    <Screen>
      <View className="gap-2">
        <Text className="font-poppins-bold text-3xl text-ink">
          Hi, {firstName}
        </Text>
        <Text className="font-poppins text-base leading-6 text-muted">
          Ready for a quick pronunciation session?
        </Text>
      </View>

      <Card variant="outline" className="gap-4 border-phonix bg-white">
        <View className="flex-row items-center gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-phonix-mint">
            <Mic color={colors.phonix.dark} size={24} />
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="font-poppins-bold text-lg text-ink">
              Start practice
            </Text>
            <Text className="font-poppins text-sm text-muted">
              Listen, speak into your mic, and get instant feedback.
            </Text>
          </View>
        </View>

        <Button label="Start practice" onPress={handleStartPractice} />
      </Card>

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
    </Screen>
  );
}
