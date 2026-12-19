import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Share, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";
import { getProgress } from "@/services/progress";
import type { SoundId, UserProgress } from "@/types";
import { ALL_SOUNDS } from "@/utils/adaptive";
import { buildWeeklyShareText, computeWeeklyReport } from "@/utils/roles";

export default function DashboardScreen() {
  const { learnerUid, learnerName } = useLocalSearchParams<{
    learnerUid?: string;
    learnerName?: string;
  }>();
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const displayName = learnerName || "Learner";

  useEffect(() => {
    if (!learnerUid) return;
    let cancelled = false;
    getProgress(learnerUid)
      .then((data) => {
        if (!cancelled) setProgress(data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [learnerUid]);

  const report = progress ? computeWeeklyReport(progress.daily) : null;

  let weakestSound: SoundId | null = null;
  if (progress) {
    let lowest = Number.POSITIVE_INFINITY;
    for (const s of ALL_SOUNDS) {
      const st = progress.sounds[s];
      if (st && st.attempts > 0) {
        const acc = st.correct / st.attempts;
        if (acc < lowest) {
          lowest = acc;
          weakestSound = s;
        }
      }
    }
  }

  async function handleShare() {
    if (!report) return;
    await Share.share({
      message: buildWeeklyShareText(displayName, report, weakestSound),
    });
  }

  return (
    <PlaceholderScreen
      title={displayName}
      description="Read-only pronunciation overview and weekly report."
      showBack
    >
      {report ? (
        <Card variant="outline" className="gap-2">
          <Text className="font-poppins-semibold text-base text-ink">
            This week vs last week
          </Text>
          <Text className="font-poppins text-sm text-ink">
            This week: {report.thisWeekWords} words · {report.thisWeekAccuracy}%
            accuracy
          </Text>
          <Text className="font-poppins text-sm text-muted">
            Last week: {report.lastWeekWords} words · {report.lastWeekAccuracy}%
            accuracy
          </Text>
          <Button
            label="Share weekly summary"
            variant="secondary"
            size="small"
            onPress={() => void handleShare()}
          />
        </Card>
      ) : null}

      <Button
        label="Sound breakdown"
        onPress={() =>
          router.push({
            pathname: "/dashboard/sounds",
            params: { learnerUid, learnerName: displayName },
          })
        }
      />
    </PlaceholderScreen>
  );
}
