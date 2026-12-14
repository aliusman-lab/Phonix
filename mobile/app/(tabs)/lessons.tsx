import { router } from "expo-router";
import { Lock } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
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
        <Text className="font-poppins-bold text-3xl text-ink">Lessons</Text>
        <Text className="font-poppins text-base text-muted">
          Choose a target sound to practise.
        </Text>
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
                className="flex-row items-center gap-4 active:bg-grey"
              >
                <ProgressRing percent={accuracy} />
                <View className="flex-1 gap-1">
                  <Text className="font-poppins-bold text-base text-ink">
                    {tipTitle}
                  </Text>
                  <Text className="font-poppins text-xs text-muted">
                    {attempts} {attempts === 1 ? "attempt" : "attempts"}
                  </Text>
                  {!mediumStatus.unlocked || !hardStatus.unlocked ? (
                    <View className="flex-row items-center gap-1">
                      <Lock color={colors.muted} size={12} />
                      <Text className="font-poppins text-xs text-muted">
                        {!mediumStatus.unlocked
                          ? "Medium & Hard locked"
                          : "Hard locked"}
                      </Text>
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
