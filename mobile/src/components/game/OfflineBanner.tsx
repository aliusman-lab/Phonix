import { CloudOff, RefreshCw } from "lucide-react-native";
import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { colors } from "@/constants/colors";

type OfflineBannerProps = {
  isOffline: boolean;
  pendingCount: number;
};

export function OfflineBanner({ isOffline, pendingCount }: OfflineBannerProps) {
  if (!isOffline && pendingCount <= 0) {
    return null;
  }

  return (
    <View className="flex-row items-center gap-2 rounded-2xl border border-soft/40 bg-transparent px-3.5 py-2.5">
      {isOffline ? (
        <CloudOff color={colors.primary} size={18} />
      ) : (
        <RefreshCw color={colors.primary} size={18} />
      )}
      <AppText variant="caption" className="flex-1 text-ink">
        {isOffline
          ? "Offline — showing cached data."
          : "Syncing saved attempts..."}{" "}
        {pendingCount > 0
          ? `${pendingCount} ${pendingCount === 1 ? "attempt" : "attempts"} queued to sync.`
          : ""}
      </AppText>
    </View>
  );
}
