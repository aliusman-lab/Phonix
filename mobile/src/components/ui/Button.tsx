import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, Text } from "react-native";
import type { PressableProps } from "react-native";
import { colors } from "@/constants/colors";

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
  primary: "bg-phonix active:bg-phonix-dark",
  secondary: "border-2 border-phonix bg-white active:bg-phonix-mint",
  ghost: "bg-transparent active:bg-grey",
};

const labelClasses: Record<ButtonVariant, string> = {
  primary: "text-white",
  secondary: "text-phonix-dark",
  ghost: "text-ink",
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
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      className={`w-full flex-row items-center justify-center gap-2 rounded-2xl ${variantClasses[variant]} ${sizeClasses[size]} ${isDisabled ? "opacity-50" : ""} ${className ?? ""}`}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === "primary" ? colors.white : colors.phonix.dark}
        />
      ) : (
        <>
          {icon}
          <Text
            className={`text-center font-poppins-semibold ${textSizeClasses[size]} ${labelClasses[variant]}`}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}