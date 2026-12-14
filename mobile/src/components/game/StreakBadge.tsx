import { Flame } from "lucide-react-native";
import { Text, View } from "react-native";
import { colors } from "@/constants/colors";

type StreakBadgeProps = {
  streak: number;
};

export function StreakBadge({ streak }: StreakBadgeProps) {
  const active = streak > 0;

  return (
    <View
      className={`flex-row items-center gap-1.5 rounded-2xl px-3 py-1.5 ${
        active ? "bg-amber-50" : "bg-grey"
      }`}
    >
      <Flame
        color={active ? colors.close : colors.muted}
        fill={active ? colors.close : "none"}
        size={18}
      />
      <Text className="font-poppins-semibold text-sm text-ink">
        {streak} {streak === 1 ? "day" : "days"}
      </Text>
    </View>
  );
}
