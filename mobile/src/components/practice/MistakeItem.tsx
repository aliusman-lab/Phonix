import { ArrowRight } from "lucide-react-native";
import { Text, View } from "react-native";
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
          <View className="rounded-xl bg-phonix-mint px-3 py-1">
            <Text className="font-poppins-semibold text-xs text-phonix-dark">
              Expected: {formatPhonemeLabel(mistake.expected)}
            </Text>
          </View>
          <ArrowRight color={colors.muted} size={16} />
          <View className="rounded-xl bg-amber-50 px-3 py-1">
            <Text className="font-poppins-semibold text-xs text-ink">
              Heard: {formatPhonemeLabel(mistake.spoken)}
            </Text>
          </View>
        </View>
      </View>

      <Text className="font-poppins text-sm leading-5 text-ink">
        {mistake.tip}
      </Text>
    </Card>
  );
}
