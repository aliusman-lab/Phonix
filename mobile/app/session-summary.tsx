import { router } from "expo-router";
import { Text, View } from "react-native";
import { BadgeCard } from "@/components/game/BadgeCard";
import { StreakBadge } from "@/components/game/StreakBadge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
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
        <Text className="font-poppins-bold text-3xl text-ink">
          Session complete
        </Text>
        <StreakBadge streak={profile?.streak ?? 0} />
      </View>

      <Card variant="mint" className="gap-3">
        <View className="flex-row items-baseline justify-between">
          <Text className="font-poppins-semibold text-base text-phonix-dark">
            Average score
          </Text>
          <Text className="font-poppins-bold text-4xl text-phonix-dark">
            {summary.averageScore}%
          </Text>
        </View>
        <Text className="font-poppins-medium text-sm text-ink">
          +{summary.pointsEarned} points earned across {summary.totalWords} words
        </Text>
      </Card>

      <View className="flex-row gap-3">
        <Card variant="outline" className="flex-1 items-center p-3">
          <Text className="font-poppins-bold text-xl text-correct">
            {summary.correctCount}
          </Text>
          <Text className="font-poppins text-xs text-muted">Correct</Text>
        </Card>
        <Card variant="outline" className="flex-1 items-center p-3">
          <Text className="font-poppins-bold text-xl text-close">
            {summary.closeCount}
          </Text>
          <Text className="font-poppins text-xs text-muted">Close</Text>
        </Card>
        <Card variant="outline" className="flex-1 items-center p-3">
          <Text className="font-poppins-bold text-xl text-error">
            {summary.tryAgainCount}
          </Text>
          <Text className="font-poppins text-xs text-muted">Try again</Text>
        </Card>
      </View>

      {weakestTip && summary.weakestSound ? (
        <Card variant="outline" className="gap-2">
          <Text className="font-poppins-semibold text-sm text-ink">
            Focus next: {weakestTip.title} ({summary.weakestSound.toUpperCase()})
          </Text>
          <Text className="font-poppins text-sm leading-5 text-muted">
            {weakestTip.instruction}
          </Text>
        </Card>
      ) : null}

      {earnedBadges.length > 0 ? (
        <View className="gap-3">
          <Text className="font-poppins-semibold text-base text-ink">
            New badges earned
          </Text>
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
