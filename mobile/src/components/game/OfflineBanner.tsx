import { CloudOff, RefreshCw } from "lucide-react-native";
import { Text, View } from "react-native";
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
    <View className="flex-row items-center gap-2 rounded-2xl border border-close bg-amber-50 px-3.5 py-2.5">
      {isOffline ? (
        <CloudOff color={colors.close} size={16} />
      ) : (
        <RefreshCw color={colors.close} size={16} />
      )}
      <Text className="flex-1 font-poppins-medium text-xs leading-4 text-ink">
        {isOffline
          ? "Offline — showing cached data."
          : "Syncing saved attempts..."}{" "}
        {pendingCount > 0
          ? `${pendingCount} ${pendingCount === 1 ? "attempt" : "attempts"} queued to sync.`
          : ""}
      </Text>
    </View>
  );
}
