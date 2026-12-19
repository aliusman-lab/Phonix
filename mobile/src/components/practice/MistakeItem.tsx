import { ArrowRight } from "lucide-react-native";
import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { colors } from "@/constants/colors";
import type { Mistake } from "@/types";
import { formatPhonemeLabel } from "@/utils/phonemes";

type MistakeItemProps = {
  mistake: Mistake;
};

export function MistakeItem({ mistake }: MistakeItemProps) {
  return (
    <Card variant="outline" className="gap-3">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2">
          <View className="rounded-xl bg-primary/[0.02] px-3 py-1">
            <AppText variant="caption" className="text-primary">
              Expected: {formatPhonemeLabel(mistake.expected)}
            </AppText>
          </View>
          <ArrowRight color={colors.ink} size={16} />
          <View className="rounded-xl border border-soft/40 px-3 py-1">
            <AppText variant="caption" className="text-ink">
              Heard: {formatPhonemeLabel(mistake.spoken)}
            </AppText>
          </View>
        </View>
      </View>

      <AppText className="text-base leading-6 text-ink">
        {mistake.tip}
      </AppText>
    </Card>
  );
}
