import * as ReactNative from "react-native";
import type { StyleProp, TextStyle } from "react-native";

export type AppTextVariant =
  | "display"
  | "title"
  | "heading"
  | "sub"
  | "body"
  | "caption"
  | "button";

type AppTextProps = ReactNative.TextProps & {
  variant?: AppTextVariant;
  className?: string;
  style?: StyleProp<TextStyle>;
};

export const DAFORA_FAUX_BOLD = false;

const variantStyles: Record<AppTextVariant, TextStyle> = {
  display: {
    fontFamily: "Montserrat_800ExtraBold",
  },
  title: {
    fontFamily: "Montserrat_800ExtraBold",
  },
  heading: {
    fontFamily: "Montserrat_700Bold",
  },
  sub: {
    fontFamily: "Poppins_600SemiBold",
  },
  body: {
    fontFamily: "Inter_400Regular",
  },
  caption: {
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.2,
  },
  button: {
    fontFamily: "Inter_500Medium",
  },
};

const variantClasses: Record<AppTextVariant, string> = {
  display: "text-[36px] leading-[44px]",
  title: "text-[32px] leading-[40px]",
  heading: "text-[22px] leading-[30px]",
  sub: "text-base leading-6",
  body: "text-base leading-6",
  caption: "text-sm leading-5",
  button: "text-base leading-[22px]",
};

function normalizeTextClasses(
  className: string | undefined,
  variant: AppTextVariant,
) {
  if (!className) return variantClasses[variant];

  const isSmallText = variant === "caption";
  const hasFontSize =
    /(^|\s)text-(xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|\[[^\]]+\])(?=\s|$)/.test(
      className,
    );
  const normalized = className
    .split(/\s+/)
    .filter((name) => name && !name.startsWith("font-poppins"))
    .map((name) => {
      if (name === "text-xs") return isSmallText ? "text-sm" : "text-base";
      if (name === "text-sm") return isSmallText ? "text-sm" : "text-base";
      if (!isSmallText && name === "leading-4") return "leading-5";
      return name;
    })
    .join(" ");

  return hasFontSize
    ? normalized
    : `${variantClasses[variant]} ${normalized}`;
}

export function AppText({
  variant = "body",
  className,
  style,
  ...props
}: AppTextProps) {
  const displayWeight =
    variant === "display" && DAFORA_FAUX_BOLD
      ? { fontWeight: "700" as const }
      : undefined;

  return (
    <ReactNative.Text
      {...props}
      className={normalizeTextClasses(className, variant)}
      style={[variantStyles[variant], displayWeight, style]}
    />
  );
}
