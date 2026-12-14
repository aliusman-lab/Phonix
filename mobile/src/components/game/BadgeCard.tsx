import {
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Lock,
  Medal,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react-native";
import { Text, View } from "react-native";
import { colors } from "@/constants/colors";
import type { BadgeDefinition } from "@/types";

type BadgeCardProps = {
  badge: BadgeDefinition;
  earnedAt?: string;
};

const ICON_MAP: Record<string, typeof Award> = {
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Medal,
  Sparkles,
  Target,
  Trophy,
};

export function BadgeCard({ badge, earnedAt }: BadgeCardProps) {
  const earned = Boolean(earnedAt);
  const Icon = ICON_MAP[badge.icon] ?? Award;

  return (
    <View
      className={`flex-1 rounded-2xl border p-4 ${
        earned ? "border-phonix bg-phonix-mint" : "border-grey bg-grey"
      }`}
    >
      <View className="mb-2 flex-row items-center justify-between">
        <View
          className={`h-10 w-10 items-center justify-center rounded-xl ${
            earned ? "bg-phonix" : "bg-white"
          }`}
        >
          <Icon color={earned ? colors.white : colors.muted} size={20} />
        </View>
        {!earned ? <Lock color={colors.muted} size={16} /> : null}
      </View>

      <Text
        className={`font-poppins-semibold text-sm ${
          earned ? "text-phonix-dark" : "text-ink"
        }`}
      >
        {badge.title}
      </Text>
      <Text className="mt-1 font-poppins text-xs leading-4 text-muted">
        {badge.description}
      </Text>
    </View>
  );
}
