import { AlertCircle, CheckCircle2, RotateCcw } from "lucide-react-native";
import { Text, View } from "react-native";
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
    containerClass: "border-2 border-correct bg-green-50",
    iconColor: colors.correct,
    Icon: CheckCircle2,
  },
  close: {
    title: "Close",
    containerClass: "border-2 border-close bg-amber-50",
    iconColor: colors.close,
    Icon: AlertCircle,
  },
  try_again: {
    title: "Try again",
    containerClass: "border-2 border-error bg-red-50",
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
          <Text className="font-poppins-bold text-2xl text-ink">
            {config.title}
          </Text>
        </View>

        <View className="items-end">
          <Text
            style={{ fontVariant: ["tabular-nums"] }}
            className="font-poppins-bold text-3xl text-ink"
          >
            {result.score}
          </Text>
          <Text className="font-poppins text-xs text-muted">out of 100</Text>
        </View>
      </View>

      <View className="border-t border-grey pt-3">
        <Text className="font-poppins text-xs uppercase text-muted">
          Target word
        </Text>
        <Text className="font-poppins-bold text-2xl text-ink">
          {result.word}
        </Text>
      </View>
    </Card>
  );
}
