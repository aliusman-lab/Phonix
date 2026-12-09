import type { PropsWithChildren } from "react";
import { View } from "react-native";

export type CardVariant = "default" | "mint" | "outline";

type CardProps = PropsWithChildren<{
  variant?: CardVariant;
  className?: string;
}>;

const variantClasses: Record<CardVariant, string> = {
  default: "bg-grey",
  mint: "bg-phonix-mint",
  outline: "border border-grey bg-white",
};

export function Card({
  children,
  variant = "default",
  className = "",
}: CardProps) {
  return (
    <View className={`rounded-2xl p-5 ${variantClasses[variant]} ${className}`}>
      {children}
    </View>
  );
}
