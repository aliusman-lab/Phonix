import { router } from "expo-router";
import { Mic, WifiOff } from "lucide-react-native";
import { Text, View } from "react-native";
import { StreakBadge } from "@/components/game/StreakBadge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/colors";
import { useAuth } from "@/hooks/useAuth";
import { useProgressStore } from "@/store/useProgressStore";
import { useSessionStore } from "@/store/useSessionStore";
import type { SoundId } from "@/types";
import { ALL_SOUNDS, buildSession } from "@/utils/adaptive";
import {
  dailyGoalProgress,
  getLocalDateString,
  levelProgress,
} from "@/utils/game";

function getFirstName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return "there";
  return trimmed.split(/\s+/)[0] ?? trimmed;
}

export default function HomeScreen() {
  const { user, profile } = useAuth();
  const progress = useProgressStore((state) => state.progress);
  const offline = useProgressStore((state) => state.offline);
  const startSession = useSessionStore((state) => state.startSession);

  const rawName = profile?.name || user?.displayName || "";
  const firstName = getFirstName(rawName);
  const isSupervisorRole =
    profile?.role === "parent" || profile?.role === "therapist";

  const todayStats = progress.daily[getLocalDateString()];
  const goalInfo = dailyGoalProgress(todayStats, profile?.dailyGoal ?? 10);
  const lvlInfo = levelProgress(profile?.points ?? 0);

  let weakestSound: SoundId | null = null;
  let lowestAcc = Number.POSITIVE_INFINITY;
  for (const sound of ALL_SOUNDS) {
    const s = progress.sounds[sound];
    if (s && s.attempts >= 5) {
      const acc = s.correct / s.attempts;
      if (acc < lowestAcc) {
        lowestAcc = acc;
        weakestSound = sound;
      }
    }
  }

  function handleStartPractice() {
    const queue = buildSession({
      mode: "adaptive",
      progress,
      userLevel: profile?.level ?? 1,
      size: 10,
      recentWordIds: Object.keys(progress.words).slice(-5),
    });
    startSession({ mode: "adaptive", wordQueue: queue });
    const firstId = queue[0];
    if (firstId) {
      router.push(`/practice/${firstId}`);
    }
  }

  return (
    <Screen>
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1">
          <Text className="font-poppins-bold text-3xl text-ink">
            Hi, {firstName}
          </Text>
          <Text className="font-poppins text-sm text-muted">
            Ready for your daily practice?
          </Text>
        </View>
        <StreakBadge streak={profile?.streak ?? 0} />
      </View>

      {offline ? (
        <View className="flex-row items-center gap-2 self-start rounded-xl bg-grey px-3 py-1.5">
          <WifiOff color={colors.muted} size={14} />
          <Text className="font-poppins text-xs text-muted">
            Offline — showing cached progress
          </Text>
        </View>
      ) : null}

      <Card variant="outline" className="gap-3">
        <View className="flex-row items-center justify-between">
          <Text className="font-poppins-semibold text-sm text-ink">
            Daily goal
          </Text>
          <Text className="font-poppins-semibold text-sm text-phonix-dark">
            {goalInfo.attempts} of {goalInfo.goal} words
          </Text>
        </View>
        <View className="h-3 w-full overflow-hidden rounded-full bg-grey">
          <View
            style={{ width: `${Math.round(goalInfo.ratio * 100)}%` }}
            className="h-full rounded-full bg-phonix"
          />
        </View>

        <View className="flex-row items-center justify-between pt-2">
          <Text className="font-poppins-semibold text-sm text-ink">
            Level {lvlInfo.level}
          </Text>
          <Text className="font-poppins text-xs text-muted">
            {profile?.points ?? 0} / {lvlInfo.nextLevelPoints} pts
          </Text>
        </View>
        <View className="h-2.5 w-full overflow-hidden rounded-full bg-grey">
          <View
            style={{ width: `${Math.round(lvlInfo.progress * 100)}%` }}
            className="h-full rounded-full bg-phonix-dark"
          />
        </View>
      </Card>

      <Card variant="outline" className="gap-4 border-phonix bg-white">
        <View className="flex-row items-center gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-phonix-mint">
            <Mic color={colors.phonix.dark} size={24} />
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="font-poppins-bold text-lg text-ink">
              Adaptive practice
            </Text>
            <Text className="font-poppins text-sm text-muted">
              10 words tailored to your strongest and weakest sounds.
            </Text>
          </View>
        </View>

        <Button label="Start practice" onPress={handleStartPractice} />
      </Card>

      {weakestSound ? (
        <Card variant="mint" className="gap-3">
          <Text className="font-poppins-semibold text-sm text-phonix-dark">
            Your weakest sound: {weakestSound.toUpperCase()}
          </Text>
          <Text className="font-poppins text-sm text-ink">
            Current accuracy: {Math.round(lowestAcc * 100)}%. Practise a focused
            lesson to boost it.
          </Text>
          <Button
            label={`Open ${weakestSound.toUpperCase()} lesson`}
            variant="secondary"
            size="small"
            onPress={() => router.push(`/lesson/${weakestSound}`)}
          />
        </Card>
      ) : null}

      {isSupervisorRole ? (
        <Card variant="outline">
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
