import { WifiOff } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { SafeAreaView } from "react-native-safe-area-context";
import { AccuracyChart } from "@/components/charts/AccuracyChart";
import { SoundBars } from "@/components/charts/SoundBars";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { colors } from "@/constants/colors";
import { useAuth } from "@/hooks/useAuth";
import {
  fetchRecentAttempts,
  flushPendingProgressWrites,
  getProgress,
} from "@/services/progress";
import { useProgressStore } from "@/store/useProgressStore";
import type { Attempt } from "@/types";
import { ALL_SOUNDS } from "@/utils/adaptive";

export default function ProgressScreen() {
  const { user, profile, refreshProfile } = useAuth();
  const progress = useProgressStore((state) => state.progress);
  const offline = useProgressStore((state) => state.offline);
  const setProgress = useProgressStore((state) => state.setProgress);

  const [days, setDays] = useState<7 | 30>(7);
  const [recentAttempts, setRecentAttempts] = useState<Attempt[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!user?.uid) return;
    let cancelled = false;
    fetchRecentAttempts(user.uid, 20)
      .then((list) => {
        if (!cancelled) {
          setRecentAttempts(list);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  async function handleRefresh() {
    if (!user?.uid) return;
    setRefreshing(true);
    try {
      if (profile) {
        await flushPendingProgressWrites(user.uid, profile);
      }
      const [fresh, list] = await Promise.all([
        getProgress(user.uid),
        fetchRecentAttempts(user.uid, 20),
      ]);
      setProgress(fresh);
      setRecentAttempts(list);
      await refreshProfile();
    } finally {
      setRefreshing(false);
    }
  }

  const totalAttempts = progress.totals.attempts;
  const overallAccuracy =
    totalAttempts > 0
      ? Math.round((progress.totals.correct / totalAttempts) * 100)
      : 0;

  const rankedSounds = ALL_SOUNDS.map((sound) => {
    const s = progress.sounds[sound];
    const attempts = s?.attempts ?? 0;
    const accuracy =
      attempts > 0 ? Math.round(((s?.correct ?? 0) / attempts) * 100) : 0;
    return { sound, attempts, accuracy };
  }).filter((s) => s.attempts > 0);

  const strongest = [...rankedSounds]
    .sort((a, b) => b.accuracy - a.accuracy)
    .slice(0, 3);
  const needsWork = [...rankedSounds]
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 3);

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ScrollView
        className="flex-1"
        contentContainerClassName="flex-grow gap-5 px-6 py-6"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={colors.primary}
          />
        }
      >
        <View className="gap-1">
          <AppText variant="title" className="text-ink">Progress</AppText>
          <AppText className="text-base text-ink">
            Your pronunciation trends and recent attempts.
          </AppText>
        </View>

        {offline ? (
          <View className="flex-row items-center gap-2 self-start rounded-xl bg-primary/10 px-3 py-1.5">
            <WifiOff color={colors.ink} size={14} />
            <AppText variant="caption" className="text-ink">
              Offline — showing cached data
            </AppText>
          </View>
        ) : null}

        <View className="flex-row gap-3">
          <Card variant="outline" className="flex-1 items-center p-3">
            <AppText className=" text-xl text-ink">
              {totalAttempts}
            </AppText>
            <AppText variant="caption" className="text-ink">Practised</AppText>
          </Card>
          <Card variant="outline" className="flex-1 items-center p-3">
            <AppText className=" text-xl text-primary">
              {overallAccuracy}%
            </AppText>
            <AppText variant="caption" className="text-ink">Accuracy</AppText>
          </Card>
          <Card variant="outline" className="flex-1 items-center p-3">
            <AppText className=" text-xl text-ink">
              {profile?.bestStreak ?? 0}d
            </AppText>
            <AppText variant="caption" className="text-ink">Best streak</AppText>
          </Card>
        </View>

        <View className="gap-2">
          <View className="flex-row items-center justify-between">
            <AppText variant="sub" className="text-ink">
              Daily accuracy
            </AppText>
            <View className="flex-row gap-2">
              {([7, 30] as const).map((d) => (
                <Pressable
                  key={d}
                  onPress={() => setDays(d)}
                  className={`min-h-12 min-w-12 items-center justify-center rounded-xl px-3 py-1 ${
                    days === d ? "bg-primary" : "bg-primary/10"
                  }`}
                >
                  <AppText
                    variant="caption"
                    className={`${
                      days === d ? "text-onPrimary" : "text-ink"
                    }`}
                  >
                    {d}d
                  </AppText>
                </Pressable>
              ))}
            </View>
          </View>
          <AccuracyChart daily={progress.daily} days={days} />
        </View>

        <View className="gap-2">
          <AppText variant="sub" className="text-ink">
            Accuracy by sound
          </AppText>
          <SoundBars sounds={progress.sounds} />
        </View>

        {rankedSounds.length > 0 ? (
          <View className="flex-row gap-3">
            <Card variant="mint" className="flex-1 gap-2 p-4">
              <AppText variant="sub" className="text-primary">
                Strongest
              </AppText>
              {strongest.map((s) => (
                <AppText
                  key={s.sound}
                  className="text-base text-ink"
                >
                  {s.sound.toUpperCase()} / {s.accuracy}%
                </AppText>
              ))}
            </Card>
            <Card variant="outline" className="flex-1 gap-2 p-4">
              <AppText variant="sub" className="text-ink">
                Needs work
              </AppText>
              {needsWork.map((s) => (
                <AppText
                  key={s.sound}
                  className="text-base text-ink"
                >
                  {s.sound.toUpperCase()} / {s.accuracy}%
                </AppText>
              ))}
            </Card>
          </View>
        ) : null}

        <View className="gap-2">
          <AppText variant="sub" className="text-ink">
            Recent attempts
          </AppText>
          {recentAttempts.length === 0 ? (
            <Card variant="outline" className="items-center gap-2 py-6">
              <AppText variant="display" className="text-center text-ink">
                Ready when you are
              </AppText>
              <AppText className="text-center text-base text-ink">
                No recent attempts yet.
              </AppText>
            </Card>
          ) : (
            recentAttempts.map((item) => (
              <Card
                key={item.id}
                variant="outline"
                className="flex-row items-center justify-between py-3"
              >
                <View>
                  <AppText variant="sub" className="text-ink">
                    {item.word ?? item.wordId}
                  </AppText>
                  <AppText variant="caption" className="text-ink">
                    {item.targetSound?.toUpperCase() ?? ""} /{" "}
                    {item.result.score}%
                  </AppText>
                </View>
                <Badge
                  label={
                    item.result.label === "correct"
                      ? "Correct"
                      : item.result.label === "close"
                        ? "Close"
                        : "Try again"
                  }
                  variant={
                    item.result.label === "correct"
                      ? "correct"
                      : item.result.label === "close"
                        ? "close"
                        : "error"
                  }
                />
              </Card>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
