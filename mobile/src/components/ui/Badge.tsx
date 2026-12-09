import { Text, View } from "react-native";

export type BadgeVariant = "default" | "correct" | "close" | "error";

type BadgeProps = {
  label: string;
  variant?: BadgeVariant;
  className?: string;
};

const variantClasses: Record<
  BadgeVariant,
  { container: string; dot: string; text: string }
> = {
  default: {
    container: "bg-phonix-mint border-phonix",
    dot: "bg-phonix",
    text: "text-phonix-dark",
  },
  correct: {
    container: "bg-green-50 border-correct",
    dot: "bg-correct",
    text: "text-ink",
  },
  close: {
    container: "bg-amber-50 border-close",
    dot: "bg-close",
    text: "text-ink",
  },
  error: {
    container: "bg-red-50 border-error",
    dot: "bg-error",
    text: "text-ink",
  },
};

export function Badge({
  label,
  variant = "default",
  className = "",
}: BadgeProps) {
  const styles = variantClasses[variant];

  return (
    <View
      className={`flex-row items-center gap-2 self-start rounded-2xl border px-3 py-2 ${styles.container} ${className}`}
    >
      <View className={`h-2.5 w-2.5 rounded-full ${styles.dot}`} />
      <Text className={`font-poppins-semibold text-sm ${styles.text}`}>
        {label}
      </Text>
    </View>
  );
}
