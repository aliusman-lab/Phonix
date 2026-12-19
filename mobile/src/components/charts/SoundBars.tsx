import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import type { SoundId, SoundProgress } from "@/types";
import { ALL_SOUNDS } from "@/utils/adaptive";

type SoundBarsProps = {
  sounds: Partial<Record<SoundId, SoundProgress>>;
};

export function SoundBars({ sounds }: SoundBarsProps) {
  const entries = ALL_SOUNDS.map((sound) => {
    const stats = sounds[sound];
    const attempts = stats?.attempts ?? 0;
    const accuracy =
      attempts > 0 ? Math.round(((stats?.correct ?? 0) / attempts) * 100) : 0;
    return { sound, attempts, accuracy };
  }).filter((item) => item.attempts > 0);

  if (entries.length === 0) {
    return (
      <Card variant="outline" className="items-center py-8">
        <AppText className=" text-sm text-ink">
          Practise a few words to see your sound-by-sound accuracy.
        </AppText>
      </Card>
    );
  }

  return (
    <Card variant="outline" className="gap-3">
      {entries.map((item) => {
        return (
          <View key={item.sound} className="gap-1">
            <View className="flex-row items-center justify-between">
              <AppText variant="caption" className="text-ink">
                {item.sound} ({item.attempts} tries)
              </AppText>
              <AppText variant="caption" className="text-ink">
                {item.accuracy}%
              </AppText>
            </View>
            <View className="h-3 w-full overflow-hidden rounded-full bg-primary/10">
              <View
                style={{ width: `${Math.max(4, item.accuracy)}%` }}
                className="h-full rounded-full bg-primary"
              />
            </View>
          </View>
        );
      })}
    </Card>
  );
}
