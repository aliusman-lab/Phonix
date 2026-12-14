import { Text, View } from "react-native";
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
        <Text className="font-poppins-medium text-sm text-muted">
          Practise a few words to see your sound-by-sound accuracy.
        </Text>
      </Card>
    );
  }

  return (
    <Card variant="outline" className="gap-3">
      {entries.map((item) => {
        const barColor =
          item.accuracy >= 80
            ? "bg-correct"
            : item.accuracy >= 55
              ? "bg-close"
              : "bg-error";

        return (
          <View key={item.sound} className="gap-1">
            <View className="flex-row items-center justify-between">
              <Text className="font-poppins-semibold text-xs uppercase text-ink">
                {item.sound} ({item.attempts} tries)
              </Text>
              <Text className="font-poppins-semibold text-xs text-ink">
                {item.accuracy}%
              </Text>
            </View>
            <View className="h-3 w-full overflow-hidden rounded-full bg-grey">
              <View
                style={{ width: `${Math.max(4, item.accuracy)}%` }}
                className={`h-full rounded-full ${barColor}`}
              />
            </View>
          </View>
        );
      })}
    </Card>
  );
}
