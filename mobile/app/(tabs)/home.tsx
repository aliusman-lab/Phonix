import { router } from "expo-router";
import { Mic, WifiOff } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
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
  const [showPracticeOptions, setShowPracticeOptions] = useState(false);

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
          <AppText variant="title" className="text-ink">
            Hi, {firstName}
          </AppText>
          <AppText variant="body" className="text-ink">
            Ready for your daily practice?
          </AppText>
        </View>
        <StreakBadge streak={profile?.streak ?? 0} />
      </View>

      {offline ? (
        <View className="flex-row items-center gap-2 self-start rounded-xl bg-primary/10 px-3 py-1.5">
          <WifiOff color={colors.ink} size={14} />
          <AppText variant="caption" className="text-ink">
            Offline — showing cached progress
          </AppText>
        </View>
      ) : null}

      <Card variant="outline" className="gap-3">
        <View className="flex-row items-center justify-between">
          <AppText variant="sub" className="text-ink">
            Daily goal
          </AppText>
          <AppText variant="sub" className="text-primary">
            {goalInfo.attempts} of {goalInfo.goal} words
          </AppText>
        </View>
        <View className="h-3 w-full overflow-hidden rounded-full bg-primary/10">
          <View
            style={{ width: `${Math.round(goalInfo.ratio * 100)}%` }}
            className="h-full rounded-full bg-primary"
          />
        </View>

        <View className="flex-row items-center justify-between pt-2">
          <AppText variant="sub" className="text-ink">
            Level {lvlInfo.level}
          </AppText>
          <AppText variant="caption" className="text-ink">
            {profile?.points ?? 0} / {lvlInfo.nextLevelPoints} pts
          </AppText>
        </View>
        <View className="h-2.5 w-full overflow-hidden rounded-full bg-primary/10">
          <View
            style={{ width: `${Math.round(lvlInfo.progress * 100)}%` }}
            className="h-full rounded-full bg-primary"
          />
        </View>
      </Card>

      <Card variant="outline" className="gap-4 border-primary/40 bg-bg">
        <View className="flex-row items-center gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
            <Mic color={colors.primary} size={24} />
          </View>
          <View className="flex-1 gap-0.5">
            <AppText variant="sub" className="text-ink">
              Adaptive practice
            </AppText>
            <AppText className="text-base text-ink">
              10 words tailored to your strongest and weakest sounds.
            </AppText>
          </View>
        </View>

        <Button
          label="Start practice"
          onPress={() => setShowPracticeOptions((current) => !current)}
        />
        {showPracticeOptions ? (
          <View className="gap-2">
            <Button label="Words" onPress={handleStartPractice} />
            <Button
              label="Tongue twisters"
              variant="secondary"
              onPress={() => router.push("/twisters")}
            />
          </View>
        ) : null}
      </Card>

      {weakestSound ? (
        <Card variant="mint" className="gap-3">
          <AppText variant="sub" className="text-primary">
            Your weakest sound: {weakestSound.toUpperCase()}
          </AppText>
          <AppText className="text-base text-ink">
            Current accuracy: {Math.round(lowestAcc * 100)}%. Practise a focused
            lesson to boost it.
          </AppText>
          <Button
            label={`Open ${weakestSound.toUpperCase()} lesson`}
            variant="secondary"
            size="small"
            onPress={() => router.push(`/lesson/${weakestSound}`)}
          />
        </Card>
      ) : null}

      {!isSupervisorRole ? (
        <Button
          label="Share with parent or therapist"
          variant="secondary"
          onPress={() => router.push("/share-code")}
        />
      ) : null}

      {isSupervisorRole ? (
        <Card variant="outline" className="gap-3">
          <AppText variant="sub" className="text-primary">
            {profile?.role === "therapist"
              ? "Therapist workspace"
              : "Parent workspace"}
          </AppText>
          <Button
            label="Open Learners"
            variant="secondary"
            size="small"
            onPress={() => router.push("/(tabs)/learners")}
          />
        </Card>
      ) : null}
    </Screen>
  );
}
