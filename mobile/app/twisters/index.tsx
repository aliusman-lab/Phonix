import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";
import twistersJson from "@/data/twisters.json";
import type { SoundId, WordLevel } from "@/types";

type TwisterItem = {
  id: string;
  text: string;
  level: WordLevel;
  targetSounds: SoundId[];
};

const TWISTERS = twistersJson as TwisterItem[];
const LEVELS: readonly WordLevel[] = ["easy", "medium", "hard"];

export default function TwistersScreen() {
  return (
    <PlaceholderScreen
      title="Tongue twisters"
      description="Practise fun sentences at your own pace. Speed is never penalised."
      showBack
    >
      {LEVELS.map((level) => {
        const items = TWISTERS.filter((t) => t.level === level);
        return (
          <View key={level} className="gap-2">
            <AppText variant="sub" className="capitalize text-ink">
              {level}
            </AppText>
            {items.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() => router.push(`/twisters/${item.id}`)}
              >
                <Card variant="outline" className="gap-2">
                  <AppText className="text-base text-ink">{item.text}</AppText>
                  <View className="flex-row flex-wrap gap-2">
                    {item.targetSounds.map((sound) => (
                      <Badge key={sound} label={sound.toUpperCase()} />
                    ))}
                  </View>
                </Card>
              </Pressable>
            ))}
          </View>
        );
      })}
    </PlaceholderScreen>
  );
}
