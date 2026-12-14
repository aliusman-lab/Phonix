import { Text, View } from "react-native";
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
          stroke={colors.grey}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.phonix.DEFAULT}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <Text className="absolute font-poppins-semibold text-xs text-ink">
        {clamped}%
      </Text>
    </View>
  );
}
