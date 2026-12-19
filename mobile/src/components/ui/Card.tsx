import type { PropsWithChildren } from "react";
import Animated, { FadeInDown } from "react-native-reanimated";

export type CardVariant = "default" | "mint" | "outline";

type CardProps = PropsWithChildren<{
  variant?: CardVariant;
  className?: string;
}>;

const variantClasses: Record<CardVariant, string> = {
  default: "border border-white/80 bg-white",
  mint: "border border-white/80 bg-white",
  outline: "border border-white/80 bg-white",
};

export function Card({
  children,
  variant = "default",
  className = "",
}: CardProps) {
  return (
    <Animated.View
      entering={FadeInDown.duration(320).springify()}
      className={`rounded-[22px] p-5 ${variantClasses[variant]} ${className}`}
      style={{
        shadowColor: "#002D72",
        shadowOpacity: 0.08,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
        elevation: 3,
      }}
    >
      {children}
    </Animated.View>
  );
}
