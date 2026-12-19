import { router } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import type { PropsWithChildren } from "react";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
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
          className="min-h-12 flex-row items-center gap-2 self-start rounded-2xl pr-4 active:bg-primary/10"
        >
          <ArrowLeft color={colors.ink} size={20} />
          <AppText className=" text-base text-ink">Back</AppText>
        </Pressable>
      ) : null}

      <View className="gap-2">
        <AppText variant="title" className="text-ink">
          {title}
        </AppText>
        <AppText className=" text-base leading-6 text-ink">
          {description}
        </AppText>
      </View>

      {children ? <View className="gap-3">{children}</View> : null}
    </Screen>
  );
}
