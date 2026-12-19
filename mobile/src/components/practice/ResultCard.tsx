import { AlertCircle, CheckCircle2, RotateCcw } from "lucide-react-native";
import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { colors } from "@/constants/colors";
import type { ScoreLabel, ScoreResult } from "@/types";

type ResultCardProps = {
  result: ScoreResult;
};

type LabelStyle = {
  title: string;
  containerClass: string;
  iconColor: string;
  Icon: typeof CheckCircle2;
};

const LABEL_CONFIG: Record<ScoreLabel, LabelStyle> = {
  correct: {
    title: "Correct",
    containerClass: "border-[1.5px] border-correct/40 bg-transparent",
    iconColor: colors.correct,
    Icon: CheckCircle2,
  },
  close: {
    title: "Close",
    containerClass: "border-[1.5px] border-close/40 bg-transparent",
    iconColor: colors.close,
    Icon: AlertCircle,
  },
  try_again: {
    title: "Try again",
    containerClass: "border-[1.5px] border-error/40 bg-transparent",
    iconColor: colors.error,
    Icon: RotateCcw,
  },
};

export function ResultCard({ result }: ResultCardProps) {
  const config = LABEL_CONFIG[result.label];
  const Icon = config.Icon;

  return (
    <Card variant="outline" className={`gap-4 ${config.containerClass}`}>
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-row items-center gap-3">
          <Icon color={config.iconColor} size={32} />
          <AppText variant="heading" className="text-ink">
            {config.title}
          </AppText>
        </View>

        <View className="items-end">
          <AppText
            variant="heading"
            style={{ fontVariant: ["tabular-nums"] }}
            className="text-3xl text-ink"
          >
            {result.score}
          </AppText>
          <AppText variant="caption" className="text-ink">
            out of 100
          </AppText>
        </View>
      </View>

      <View className="border-t border-soft/40 pt-3">
        <AppText variant="heading" className="text-ink">
          {result.word}
        </AppText>
      </View>
    </Card>
  );
}
