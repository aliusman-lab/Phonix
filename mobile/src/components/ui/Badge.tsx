import {
  AlertCircle,
  CheckCircle2,
  RotateCcw,
} from "lucide-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { colors } from "@/constants/colors";

export type BadgeVariant = "default" | "correct" | "close" | "error";

type BadgeProps = {
  label: string;
  variant?: BadgeVariant;
  className?: string;
  icon?: ReactNode;
};

const variantClasses: Record<
  BadgeVariant,
  { container: string; text: string; Icon?: typeof CheckCircle2; color: string }
> = {
  default: {
    container: "border-soft/40 bg-transparent",
    text: "text-primary",
    color: colors.primary,
  },
  correct: {
    container: "border-correct/40 bg-transparent",
    text: "text-correct",
    Icon: CheckCircle2,
    color: colors.correct,
  },
  close: {
    container: "border-close/40 bg-transparent",
    text: "text-close",
    Icon: AlertCircle,
    color: colors.close,
  },
  error: {
    container: "border-error/40 bg-transparent",
    text: "text-error",
    Icon: RotateCcw,
    color: colors.error,
  },
};

export function Badge({
  label,
  variant = "default",
  className = "",
  icon,
}: BadgeProps) {
  const styles = variantClasses[variant];
  const StateIcon = styles.Icon;

  return (
    <View
      className={`min-h-12 flex-row items-center gap-2 self-start rounded-2xl border px-3 py-2 ${styles.container} ${className}`}
    >
      {icon}
      {!icon && StateIcon ? (
        <StateIcon color={styles.color} size={18} />
      ) : null}
      <AppText variant="caption" className={styles.text}>
        {label}
      </AppText>
    </View>
  );
}
