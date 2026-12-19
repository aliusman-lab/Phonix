import { Flame } from "lucide-react-native";
import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { colors } from "@/constants/colors";

type StreakBadgeProps = {
  streak: number;
};

export function StreakBadge({ streak }: StreakBadgeProps) {
  const active = streak > 0;

  return (
    <View
      className={`flex-row items-center gap-1.5 rounded-2xl px-3 py-1.5 ${
        "bg-primary/10"
      }`}
    >
      <Flame
        color={colors.primary}
        fill={active ? colors.primary : "none"}
        size={18}
      />
      <AppText variant="caption" className="text-ink">
        {streak} {streak === 1 ? "day" : "days"}
      </AppText>
    </View>
  );
}
