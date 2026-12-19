import { View } from "react-native";

type LevelBarsProps = {
  level: number;
  active: boolean;
};

const BAR_WEIGHTS = [0.4, 0.65, 0.9, 1, 0.85, 0.6, 0.45];

export function LevelBars({ level, active }: LevelBarsProps) {
  const clamped = Math.max(0, Math.min(1, level));

  return (
    <View
      className="h-12 flex-row items-center justify-center gap-2"
      accessibilityLabel="Microphone volume level"
    >
      {BAR_WEIGHTS.map((weight, index) => {
        const scaleY = active ? Math.max(0.2, clamped * weight) : 0.2;

        return (
          <View
            key={index}
            style={{ transform: [{ scaleY }] }}
            className={`h-10 w-2 rounded-full ${
              active ? "bg-primary" : "bg-primary/10"
            }`}
          />
        );
      })}
    </View>
  );
}
