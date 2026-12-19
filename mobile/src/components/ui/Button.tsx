import type { ReactNode } from "react";
import { ActivityIndicator, Pressable } from "react-native";
import type { PressableProps } from "react-native";
import { BlurView } from "expo-blur";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { AppText } from "@/components/ui/AppText";
import { colors } from "@/constants/colors";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "small" | "medium" | "large";

type ButtonProps = Omit<PressableProps, "children" | "disabled"> & {
  label: string;
  icon?: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary: "overflow-hidden border border-white/70",
  secondary:
    "border-[1.5px] border-primary/40 bg-white/80 active:bg-primary/10",
  ghost: "bg-transparent active:bg-primary/10",
};

const labelClasses: Record<ButtonVariant, string> = {
  primary: "text-onPrimary",
  secondary: "text-primary",
  ghost: "text-primary",
};

const sizeClasses: Record<ButtonSize, string> = {
  small: "min-h-12 px-4",
  medium: "min-h-[52px] px-5",
  large: "min-h-14 px-6",
};

const textSizeClasses: Record<ButtonSize, string> = {
  small: "text-sm",
  medium: "text-base",
  large: "text-lg",
};

export function Button({
  label,
  icon,
  variant = "primary",
  size = "medium",
  loading = false,
  disabled = false,
  className,
  style,
  onPressIn,
  onPressOut,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPressIn={(event) => {
        // eslint-disable-next-line react-hooks/immutability
        scale.value = withSpring(0.97, { damping: 15, stiffness: 320 });
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        // eslint-disable-next-line react-hooks/immutability
        scale.value = withSpring(1, { damping: 15, stiffness: 320 });
        onPressOut?.(event);
      }}
      className={`w-full flex-row items-center justify-center gap-2 rounded-2xl ${
        isDisabled ? "bg-soft/40" : variantClasses[variant]
      } ${sizeClasses[size]} ${className ?? ""}`}
      style={[
        animatedStyle,
        variant === "primary" && !isDisabled
          ? { backgroundColor: "rgba(0,82,204,0.92)" }
          : undefined,
        style,
      ]}
      {...props}
    >
      {variant === "primary" && !isDisabled ? (
        <BlurView
          intensity={28}
          tint="light"
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
          }}
        />
      ) : null}
      {loading ? (
        <ActivityIndicator
          color={
            isDisabled
              ? colors.ink
              : variant === "primary"
                ? colors.onPrimary
                : colors.primary
          }
        />
      ) : (
        <>
          {icon}
          <AppText
            variant="button"
            className={`text-center ${textSizeClasses[size]} ${isDisabled ? "text-ink" : labelClasses[variant]}`}
          >
            {label}
          </AppText>
        </>
      )}
    </AnimatedPressable>
  );
}