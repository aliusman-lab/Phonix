import { Mic, RotateCcw, Square } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { colors } from "@/constants/colors";

export type MicButtonVisualState = "idle" | "recording" | "recorded";

type MicButtonProps = {
  state: MicButtonVisualState;
  disabled?: boolean;
  onPress: () => void;
};

export function MicButton({
  state,
  disabled = false,
  onPress,
}: MicButtonProps) {
  const isRecording = state === "recording";
  const isRecorded = state === "recorded";

  const label = isRecording
    ? "Tap to stop"
    : isRecorded
      ? "Tap to record again"
      : "Tap to record";

  return (
    <View className="items-center gap-3">
      <View
        className="items-center justify-center rounded-full bg-primary/10 p-3"
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onPress}
          className={`h-24 w-24 items-center justify-center rounded-full ${
            isRecording
              ? "bg-primary active:opacity-90"
              : isRecorded
                ? "border-[1.5px] border-primary/40 bg-bg active:bg-primary/10"
                : "bg-primary active:opacity-90"
          } ${disabled ? "opacity-50" : ""}`}
        >
          {isRecording ? (
            <Square color={colors.onPrimary} fill={colors.onPrimary} size={28} />
          ) : isRecorded ? (
            <RotateCcw color={colors.primary} size={30} />
          ) : (
            <Mic color={colors.onPrimary} size={34} />
          )}
        </Pressable>
      </View>

      <AppText variant="caption" className="text-ink">
        {label}
      </AppText>
    </View>
  );
}
