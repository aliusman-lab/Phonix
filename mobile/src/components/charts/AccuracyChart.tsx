import { useWindowDimensions } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { LineChart } from "react-native-chart-kit";
import { Card } from "@/components/ui/Card";
import { colors } from "@/constants/colors";
import type { DailyProgress } from "@/types";
import { getLocalDateString } from "@/utils/game";

type AccuracyChartProps = {
  daily: Record<string, DailyProgress>;
  days: 7 | 30;
};

export function AccuracyChart({ daily, days }: AccuracyChartProps) {
  const { width } = useWindowDimensions();
  const chartWidth = Math.max(240, width - 80);

  const labels: string[] = [];
  const values: number[] = [];
  const now = new Date();

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = getLocalDateString(d);
    const entry = daily[key];
    if (entry && entry.attempts > 0) {
      labels.push(key.slice(5));
      values.push(Math.round((entry.correct / entry.attempts) * 100));
    }
  }

  if (values.length === 0) {
    return (
      <Card variant="outline" className="items-center py-8">
        <AppText className=" text-sm text-ink">
          No daily practice data in the last {days} days yet.
        </AppText>
      </Card>
    );
  }

  // Keep x-axis labels sparse on 30-day view so they never overlap on small screens.
  const displayLabels = labels.map((lbl, idx) =>
    labels.length <= 7 || idx === 0 || idx === labels.length - 1 || idx % 5 === 0
      ? lbl
      : "",
  );

  return (
    <Card variant="outline" className="overflow-hidden p-3">
      <LineChart
        data={{
          labels: displayLabels,
          datasets: [{ data: values }],
        }}
        width={chartWidth}
        height={180}
        yAxisSuffix="%"
        fromZero
        chartConfig={{
          backgroundColor: colors.bg,
          backgroundGradientFrom: colors.bg,
          backgroundGradientTo: colors.bg,
          decimalPlaces: 0,
          color: () => colors.primary,
          labelColor: () => colors.ink,
          propsForBackgroundLines: {
            stroke: colors.soft,
          },
          propsForLabels: {
            fontFamily: "Inter_500Medium",
            fontSize: 14,
          },
          propsForDots: {
            r: "4",
            strokeWidth: "2",
            stroke: colors.primary,
          },
        }}
        withShadow={false}
        bezier
      />
    </Card>
  );
}
