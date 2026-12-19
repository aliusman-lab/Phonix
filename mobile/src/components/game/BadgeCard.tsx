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
import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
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
        earned
          ? "border-primary/40 bg-primary/[0.02]"
          : "border-soft/40 bg-transparent"
      }`}
    >
      <View className="mb-2 flex-row items-center justify-between">
        <View
          className={`h-10 w-10 items-center justify-center rounded-xl ${
            earned ? "bg-primary" : "bg-primary/10"
          }`}
        >
          <Icon color={earned ? colors.onPrimary : colors.ink} size={20} />
        </View>
        {!earned ? <Lock color={colors.ink} size={16} /> : null}
      </View>

      <AppText
        variant="sub"
        className={earned ? "text-primary" : "text-ink"}
      >
        {badge.title}
      </AppText>
      <AppText variant="caption" className="mt-1 text-ink">
        {badge.description}
      </AppText>
    </View>
  );
}
