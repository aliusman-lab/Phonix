import { Mic, RotateCcw, Square } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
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
        className={`items-center justify-center rounded-full p-3 ${
          isRecording ? "bg-red-100" : "bg-phonix-mint"
        }`}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onPress}
          className={`h-24 w-24 items-center justify-center rounded-full ${
            isRecording
              ? "bg-error active:opacity-90"
              : isRecorded
                ? "border-2 border-phonix bg-white active:bg-phonix-mint"
                : "bg-phonix active:bg-phonix-dark"
          } ${disabled ? "opacity-50" : ""}`}
        >
          {isRecording ? (
            <Square color={colors.white} fill={colors.white} size={28} />
          ) : isRecorded ? (
            <RotateCcw color={colors.phonix.dark} size={30} />
          ) : (
            <Mic color={colors.white} size={34} />
          )}
        </Pressable>
      </View>

      <Text className="font-poppins-medium text-sm text-muted">{label}</Text>
    </View>
  );
}
