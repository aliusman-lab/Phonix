import { router } from "expo-router";
import { Lock } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { ProgressRing } from "@/components/game/ProgressRing";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/colors";
import tipsJson from "@/data/tips.json";
import { useAuth } from "@/hooks/useAuth";
import { useProgressStore } from "@/store/useProgressStore";
import type { TipsCatalog } from "@/types";
import { ALL_SOUNDS, isLevelUnlocked } from "@/utils/adaptive";

const tipsCatalog = tipsJson as TipsCatalog;

export default function LessonsScreen() {
  const { profile } = useAuth();
  const progress = useProgressStore((state) => state.progress);
  const userLevel = profile?.level ?? 1;

  return (
    <Screen>
      <View className="gap-1">
        <AppText variant="title" className="text-ink">Lessons</AppText>
        <AppText className="text-base text-ink">
          Choose a target sound to practise.
        </AppText>
      </View>

      <View className="gap-3">
        {ALL_SOUNDS.map((sound) => {
          const stats = progress.sounds[sound];
          const attempts = stats?.attempts ?? 0;
          const accuracy =
            attempts > 0 ? ((stats?.correct ?? 0) / attempts) * 100 : 0;
          const mediumStatus = isLevelUnlocked(
            sound,
            "medium",
            progress,
            userLevel,
          );
          const hardStatus = isLevelUnlocked(sound, "hard", progress, userLevel);
          const tipTitle = tipsCatalog.sounds[sound]?.title ?? sound.toUpperCase();

          return (
            <Pressable
              key={sound}
              accessibilityRole="button"
              onPress={() => router.push(`/lesson/${sound}`)}
            >
              <Card
                variant="outline"
                className="flex-row items-center gap-4 active:bg-primary/10"
              >
                <ProgressRing percent={accuracy} />
                <View className="flex-1 gap-1">
                  <AppText variant="sub" className="text-ink">
                    {tipTitle}
                  </AppText>
                  <AppText variant="caption" className="text-ink">
                    {attempts} {attempts === 1 ? "attempt" : "attempts"}
                  </AppText>
                  {!mediumStatus.unlocked || !hardStatus.unlocked ? (
                    <View className="flex-row items-center gap-1">
                      <Lock color={colors.ink} size={12} />
                      <AppText variant="caption" className="text-ink">
                        {!mediumStatus.unlocked
                          ? "Medium & Hard locked"
                          : "Hard locked"}
                      </AppText>
                    </View>
                  ) : null}
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}
