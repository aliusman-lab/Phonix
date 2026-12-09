import { router } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import type { PropsWithChildren } from "react";
import { Pressable, Text, View } from "react-native";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/colors";

type PlaceholderScreenProps = PropsWithChildren<{
  title: string;
  description: string;
  showBack?: boolean;
}>;

export function PlaceholderScreen({
  title,
  description,
  showBack = false,
  children,
}: PlaceholderScreenProps) {
  return (
    <Screen>
      {showBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          className="min-h-12 flex-row items-center gap-2 self-start rounded-2xl pr-4 active:bg-grey"
        >
          <ArrowLeft color={colors.ink} size={20} />
          <Text className="font-poppins-medium text-base text-ink">Back</Text>
        </Pressable>
      ) : null}

      <View className="gap-2">
        <Text className="font-poppins-bold text-3xl text-ink">{title}</Text>
        <Text className="font-poppins text-base leading-6 text-muted">
          {description}
        </Text>
      </View>

      {children ? <View className="gap-3">{children}</View> : null}
    </Screen>
  );
}
