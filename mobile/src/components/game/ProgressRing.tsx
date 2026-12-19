import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import Svg, { Circle } from "react-native-svg";
import { colors } from "@/constants/colors";

type ProgressRingProps = {
  percent: number;
  size?: number;
  strokeWidth?: number;
};

export function ProgressRing({
  percent,
  size = 56,
  strokeWidth = 6,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <View
      style={{ width: size, height: size }}
      className="items-center justify-center"
    >
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.soft}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.primary}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <AppText variant="caption" className="absolute text-ink">
        {clamped}%
      </AppText>
    </View>
  );
}
