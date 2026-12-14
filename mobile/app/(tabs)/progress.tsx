import { WifiOff } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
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
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView
        className="flex-1"
        contentContainerClassName="flex-grow gap-5 px-6 py-6"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={colors.phonix.DEFAULT}
          />
        }
      >
        <View className="gap-1">
          <Text className="font-poppins-bold text-3xl text-ink">Progress</Text>
          <Text className="font-poppins text-base text-muted">
            Your pronunciation trends and recent attempts.
          </Text>
        </View>

        {offline ? (
          <View className="flex-row items-center gap-2 self-start rounded-xl bg-grey px-3 py-1.5">
            <WifiOff color={colors.muted} size={14} />
            <Text className="font-poppins text-xs text-muted">
              Offline — showing cached data
            </Text>
          </View>
        ) : null}

        <View className="flex-row gap-3">
          <Card variant="outline" className="flex-1 items-center p-3">
            <Text className="font-poppins-bold text-xl text-ink">
              {totalAttempts}
            </Text>
            <Text className="font-poppins text-xs text-muted">Practised</Text>
          </Card>
          <Card variant="outline" className="flex-1 items-center p-3">
            <Text className="font-poppins-bold text-xl text-phonix-dark">
              {overallAccuracy}%
            </Text>
            <Text className="font-poppins text-xs text-muted">Accuracy</Text>
          </Card>
          <Card variant="outline" className="flex-1 items-center p-3">
            <Text className="font-poppins-bold text-xl text-ink">
              {profile?.bestStreak ?? 0}d
            </Text>
            <Text className="font-poppins text-xs text-muted">Best streak</Text>
          </Card>
        </View>

        <View className="gap-2">
          <View className="flex-row items-center justify-between">
            <Text className="font-poppins-semibold text-base text-ink">
              Daily accuracy
            </Text>
            <View className="flex-row gap-2">
              {([7, 30] as const).map((d) => (
                <Pressable
                  key={d}
                  onPress={() => setDays(d)}
                  className={`rounded-xl px-3 py-1 ${
                    days === d ? "bg-phonix" : "bg-grey"
                  }`}
                >
                  <Text
                    className={`font-poppins-semibold text-xs ${
                      days === d ? "text-white" : "text-ink"
                    }`}
                  >
                    {d}d
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          <AccuracyChart daily={progress.daily} days={days} />
        </View>

        <View className="gap-2">
          <Text className="font-poppins-semibold text-base text-ink">
            Accuracy by sound
          </Text>
          <SoundBars sounds={progress.sounds} />
        </View>

        {rankedSounds.length > 0 ? (
          <View className="flex-row gap-3">
            <Card variant="mint" className="flex-1 gap-2 p-4">
              <Text className="font-poppins-semibold text-xs uppercase text-phonix-dark">
                Strongest
              </Text>
              {strongest.map((s) => (
                <Text
                  key={s.sound}
                  className="font-poppins-medium text-sm text-ink"
                >
                  {s.sound.toUpperCase()} · {s.accuracy}%
                </Text>
              ))}
            </Card>
            <Card variant="outline" className="flex-1 gap-2 p-4">
              <Text className="font-poppins-semibold text-xs uppercase text-muted">
                Needs work
              </Text>
              {needsWork.map((s) => (
                <Text
                  key={s.sound}
                  className="font-poppins-medium text-sm text-ink"
                >
                  {s.sound.toUpperCase()} · {s.accuracy}%
                </Text>
              ))}
            </Card>
          </View>
        ) : null}

        <View className="gap-2">
          <Text className="font-poppins-semibold text-base text-ink">
            Recent attempts
          </Text>
          {recentAttempts.length === 0 ? (
            <Card variant="outline" className="items-center py-6">
              <Text className="font-poppins text-sm text-muted">
                No recent attempts yet.
              </Text>
            </Card>
          ) : (
            recentAttempts.map((item) => (
              <Card
                key={item.id}
                variant="outline"
                className="flex-row items-center justify-between py-3"
              >
                <View>
                  <Text className="font-poppins-semibold text-sm text-ink">
                    {item.word ?? item.wordId}
                  </Text>
                  <Text className="font-poppins text-xs text-muted">
                    {item.targetSound?.toUpperCase() ?? ""} ·{" "}
                    {item.result.score}%
                  </Text>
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
