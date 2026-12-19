import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, Lock } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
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
        className="min-h-12 flex-row items-center gap-2 self-start rounded-2xl pr-4 active:bg-primary/10"
      >
        <ArrowLeft color={colors.ink} size={20} />
        <AppText className=" text-base text-ink">Back</AppText>
      </Pressable>

      <View className="gap-2">
        <AppText variant="title" className="text-ink">
          {soundTip?.title ?? `${resolvedSound.toUpperCase()} Sound`}
        </AppText>
        <AppText className=" text-sm leading-5 text-ink">
          {soundTip?.instruction}
        </AppText>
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
              <AppText variant="sub" className="capitalize text-ink">
                {level}
              </AppText>
              {!lockInfo.unlocked ? (
                <View className="flex-row items-center gap-1">
                  <Lock color={colors.ink} size={14} />
                  <AppText className=" text-xs text-ink">Locked</AppText>
                </View>
              ) : null}
            </View>

            {!lockInfo.unlocked ? (
              <Card variant="default" className="p-4">
                <AppText className=" text-xs leading-5 text-ink">
                  {lockInfo.reason}
                </AppText>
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
                        className="flex-row items-center justify-between py-3.5 active:bg-primary/10"
                      >
                        <AppText variant="sub" className="text-ink">
                          {word.word}
                        </AppText>
                        {wordStats ? (
                          <Badge
                            label={`Best: ${wordStats.bestScore}%`}
                          />
                        ) : (
                          <AppText className=" text-xs text-primary">
                            Practice
                          </AppText>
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
