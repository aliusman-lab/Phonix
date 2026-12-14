import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, Lock } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/colors";
import tipsJson from "@/data/tips.json";
import { useAuth } from "@/hooks/useAuth";
import { useProgressStore } from "@/store/useProgressStore";
import { useSessionStore } from "@/store/useSessionStore";
import type { SoundId, TipsCatalog, WordLevel } from "@/types";
import { ALL_SOUNDS, buildSession, isLevelUnlocked } from "@/utils/adaptive";
import { filterLocalWords } from "@/utils/words";

const tipsCatalog = tipsJson as TipsCatalog;
const LEVELS: readonly WordLevel[] = ["easy", "medium", "hard"];

export default function LessonScreen() {
  const { soundId } = useLocalSearchParams<{ soundId?: string | string[] }>();
  const rawSound = Array.isArray(soundId) ? soundId[0] : (soundId ?? "th");
  const resolvedSound = ALL_SOUNDS.includes(rawSound as SoundId)
    ? (rawSound as SoundId)
    : "th";

  const { profile } = useAuth();
  const progress = useProgressStore((state) => state.progress);
  const startSession = useSessionStore((state) => state.startSession);
  const userLevel = profile?.level ?? 1;

  const soundTip = tipsCatalog.sounds[resolvedSound];
  const allWords = filterLocalWords({ sound: resolvedSound });

  function handleStartLesson() {
    const queue = buildSession({
      mode: "lesson",
      soundId: resolvedSound,
      progress,
      userLevel,
      size: 10,
    });
    startSession({
      mode: "lesson",
      soundId: resolvedSound,
      wordQueue: queue,
    });
    if (queue[0]) {
      router.push(`/practice/${queue[0]}`);
    }
  }

  return (
    <Screen>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.back()}
        className="min-h-12 flex-row items-center gap-2 self-start rounded-2xl pr-4 active:bg-grey"
      >
        <ArrowLeft color={colors.ink} size={20} />
        <Text className="font-poppins-medium text-base text-ink">Back</Text>
      </Pressable>

      <View className="gap-2">
        <Text className="font-poppins-bold text-3xl text-ink">
          {soundTip?.title ?? `${resolvedSound.toUpperCase()} Sound`}
        </Text>
        <Text className="font-poppins text-sm leading-5 text-muted">
          {soundTip?.instruction}
        </Text>
      </View>

      <Button label="Start lesson" onPress={handleStartLesson} />

      {LEVELS.map((level) => {
        const words = allWords.filter((w) => w.level === level);
        const lockInfo = isLevelUnlocked(
          resolvedSound,
          level,
          progress,
          userLevel,
        );

        return (
          <View key={level} className="gap-2.5">
            <View className="flex-row items-center justify-between">
              <Text className="font-poppins-bold text-lg capitalize text-ink">
                {level}
              </Text>
              {!lockInfo.unlocked ? (
                <View className="flex-row items-center gap-1">
                  <Lock color={colors.muted} size={14} />
                  <Text className="font-poppins text-xs text-muted">Locked</Text>
                </View>
              ) : null}
            </View>

            {!lockInfo.unlocked ? (
              <Card variant="default" className="p-4">
                <Text className="font-poppins text-xs leading-5 text-muted">
                  {lockInfo.reason}
                </Text>
              </Card>
            ) : (
              <View className="gap-2">
                {words.map((word) => {
                  const wordStats = progress.words[word.id];
                  return (
                    <Pressable
                      key={word.id}
                      accessibilityRole="button"
                      onPress={() => router.push(`/practice/${word.id}`)}
                    >
                      <Card
                        variant="outline"
                        className="flex-row items-center justify-between py-3.5 active:bg-grey"
                      >
                        <Text className="font-poppins-semibold text-base text-ink">
                          {word.word}
                        </Text>
                        {wordStats ? (
                          <Badge
                            label={`Best: ${wordStats.bestScore}%`}
                            variant={
                              wordStats.bestScore >= 85
                                ? "correct"
                                : wordStats.bestScore >= 60
                                  ? "close"
                                  : "default"
                            }
                          />
                        ) : (
                          <Text className="font-poppins text-xs text-phonix-dark">
                            Practice
                          </Text>
                        )}
                      </Card>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        );
      })}
    </Screen>
  );
}
