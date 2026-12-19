import type { PropsWithChildren } from "react";
import { ScrollView, type ScrollViewProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type ScreenProps = PropsWithChildren<{
  className?: string;
  refreshControl?: ScrollViewProps["refreshControl"];
}>;

export function Screen({
  children,
  className = "",
  refreshControl,
}: ScreenProps) {
  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ScrollView
        className="flex-1"
        contentContainerClassName={`flex-grow gap-5 px-5 py-5 pb-28 ${className}`}
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
