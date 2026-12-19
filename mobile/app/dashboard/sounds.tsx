import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { SoundBars } from "@/components/charts/SoundBars";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";
import { getProgress } from "@/services/progress";
import type { UserProgress } from "@/types";

export default function DashboardSoundsScreen() {
  const { learnerUid, learnerName } = useLocalSearchParams<{
    learnerUid?: string;
    learnerName?: string;
  }>();
  const [progress, setProgress] = useState<UserProgress | null>(null);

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

  return (
    <PlaceholderScreen
      title="Sound breakdown"
      description={`${learnerName || "Learner"}'s accuracy per target sound.`}
      showBack
    >
      <SoundBars sounds={progress?.sounds ?? {}} />
    </PlaceholderScreen>
  );
}
