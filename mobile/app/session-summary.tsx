import { router } from "expo-router";
import { AlertCircle, CheckCircle2, RotateCcw } from "lucide-react-native";
import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { BadgeCard } from "@/components/game/BadgeCard";
import { StreakBadge } from "@/components/game/StreakBadge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/colors";
import tipsJson from "@/data/tips.json";
import { useAuth } from "@/hooks/useAuth";
import { useProgressStore } from "@/store/useProgressStore";
import { useSessionStore } from "@/store/useSessionStore";
import type { TipsCatalog } from "@/types";
import { buildSession } from "@/utils/adaptive";
import { ALL_BADGES } from "@/utils/badges";

const tipsCatalog = tipsJson as TipsCatalog;

export default function SessionSummaryScreen() {
  const { profile } = useAuth();
  const progress = useProgressStore((state) => state.progress);
  const mode = useSessionStore((state) => state.mode);
  const soundId = useSessionStore((state) => state.soundId);
  const getSummary = useSessionStore((state) => state.getSummary);
  const startSession = useSessionStore((state) => state.startSession);
  const endSession = useSessionStore((state) => state.endSession);

  const summary = getSummary();
  const earnedBadges = ALL_BADGES.filter((b) =>
    summary.newBadgeIds.includes(b.id),
  );
  const weakestTip = summary.weakestSound
    ? tipsCatalog.sounds[summary.weakestSound]
    : null;

  function handlePracticeAgain() {
    const queue = buildSession({
      mode: mode === "lesson" ? "lesson" : "adaptive",
      soundId: soundId ?? undefined,
      progress,
      userLevel: profile?.level ?? 1,
      size: 10,
    });
    startSession({
      mode: mode === "lesson" ? "lesson" : "adaptive",
      soundId: soundId ?? undefined,
      wordQueue: queue,
    });
    const firstWordId = queue[0];
    if (firstWordId) {
      router.replace(`/practice/${firstWordId}`);
    } else {
      router.replace("/(tabs)/home");
    }
  }

  function handleReviewMistakes() {
    if (summary.failedWordIds.length === 0) return;
    startSession({
      mode: "review",
      wordQueue: summary.failedWordIds,
    });
    router.replace(`/practice/${summary.failedWordIds[0]}`);
  }

  function handleHome() {
    endSession();
    router.replace("/(tabs)/home");
  }

  return (
    <Screen>
      <View className="flex-row items-center justify-between">
        <AppText variant="display" className="text-ink">
          Session complete
        </AppText>
        <StreakBadge streak={profile?.streak ?? 0} />
      </View>

      <Card variant="mint" className="gap-3 border-primary bg-primary">
        <View className="flex-row items-baseline justify-between">
          <AppText variant="sub" className="text-onPrimary">
            Average score
          </AppText>
          <AppText variant="title" className="text-4xl text-onPrimary">
            {summary.averageScore}%
          </AppText>
        </View>
        <AppText className="text-base text-onPrimary">
          +{summary.pointsEarned} points earned across {summary.totalWords} words
        </AppText>
      </Card>

      <View className="flex-row gap-3">
        <Card variant="outline" className="flex-1 items-center p-3">
          <View className="flex-row items-center gap-1">
            <CheckCircle2 color={colors.correct} size={18} />
            <AppText className="text-xl text-correct">
              {summary.correctCount}
            </AppText>
          </View>
          <AppText variant="caption" className="text-ink">Correct</AppText>
        </Card>
        <Card variant="outline" className="flex-1 items-center p-3">
          <View className="flex-row items-center gap-1">
            <AlertCircle color={colors.close} size={18} />
            <AppText className="text-xl text-close">
              {summary.closeCount}
            </AppText>
          </View>
          <AppText variant="caption" className="text-ink">Close</AppText>
        </Card>
        <Card variant="outline" className="flex-1 items-center p-3">
          <View className="flex-row items-center gap-1">
            <RotateCcw color={colors.error} size={18} />
            <AppText className="text-xl text-error">
              {summary.tryAgainCount}
            </AppText>
          </View>
          <AppText variant="caption" className="text-ink">Try again</AppText>
        </Card>
      </View>

      {weakestTip && summary.weakestSound ? (
        <Card variant="outline" className="gap-2">
          <AppText variant="sub" className="text-ink">
            Focus next: {weakestTip.title} ({summary.weakestSound.toUpperCase()})
          </AppText>
          <AppText className="text-base leading-6 text-ink">
            {weakestTip.instruction}
          </AppText>
        </Card>
      ) : null}

      {earnedBadges.length > 0 ? (
        <View className="gap-3">
          <AppText variant="sub" className="text-ink">
            New badges earned
          </AppText>
          <View className="flex-row flex-wrap gap-3">
            {earnedBadges.map((badge) => (
              <BadgeCard
                key={badge.id}
                badge={badge}
                earnedAt={new Date().toISOString()}
              />
            ))}
          </View>
        </View>
      ) : null}

      <View className="gap-3 pt-2">
        <Button label="Practice again" onPress={handlePracticeAgain} />
        {summary.failedWordIds.length > 0 ? (
          <Button
            label={`Review mistakes (${summary.failedWordIds.length})`}
            variant="secondary"
            onPress={handleReviewMistakes}
          />
        ) : null}
        <Button label="Home" variant="ghost" onPress={handleHome} />
      </View>
    </Screen>
  );
}
