import { router } from "expo-router";
import { AudioLines, Mic, Target } from "lucide-react-native";
import { useRef, useState } from "react";
import { FlatList, Pressable, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { colors } from "@/constants/colors";
import { APP_NAME, DISCLAIMER } from "@/constants/config";
import { useAuth } from "@/hooks/useAuth";

type OnboardingSlide = {
  id: string;
  title: string;
  body: string;
  Icon: typeof AudioLines;
  showDisclaimer?: boolean;
};

const SLIDES: readonly OnboardingSlide[] = [
  {
    id: "feedback",
    title: "Say a word, get instant feedback",
    body: "Practise everyday English words at your own pace and see whether your pronunciation is Correct, Close, or needs another try.",
    Icon: AudioLines,
  },
  {
    id: "sounds",
    title: "Know exactly which sound to fix",
    body: "Spot the specific sound that tripped you up—like TH, R, S, or V—with clear tips on how to shape each word.",
    Icon: Target,
  },
  {
    id: "mic-disclaimer",
    title: "Microphone and disclaimer",
    body: `${APP_NAME} needs your microphone to hear your pronunciation during practice. We will ask for microphone permission when you start practising.`,
    Icon: Mic,
    showDisclaimer: true,
  },
];

export default function OnboardingScreen() {
  const { width } = useWindowDimensions();
  const { completeOnboarding } = useAuth();
  const listRef = useRef<FlatList<OnboardingSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const isLastSlide = activeIndex === SLIDES.length - 1;

  async function handleFinish() {
    if (submitting) return;
    setSubmitting(true);
    try {
      await completeOnboarding();
      router.replace("/(auth)/login");
    } finally {
      setSubmitting(false);
    }
  }

  function handleNext() {
    if (isLastSlide) {
      void handleFinish();
      return;
    }

    const nextIndex = activeIndex + 1;
    listRef.current?.scrollToIndex({ index: nextIndex, animated: true });
    setActiveIndex(nextIndex);
  }

  function handleMomentumScrollEnd(
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) {
    if (width <= 0) return;
    const index = Math.round(event.nativeEvent.contentOffset.x / width);
    setActiveIndex(Math.max(0, Math.min(SLIDES.length - 1, index)));
  }

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-row items-center justify-between px-6 pt-3">
        <AppText variant="heading" className="text-primary">
          {APP_NAME}
        </AppText>
        {!isLastSlide ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void handleFinish()}
            className="min-h-12 justify-center rounded-2xl px-3 active:bg-primary/10"
          >
            <AppText className=" text-sm text-ink">Skip</AppText>
          </Pressable>
        ) : (
          <View className="min-h-12" />
        )}
      </View>

      {/* TODO(phase-4): Request microphone permission during first practice, not here. */}
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        renderItem={({ item }) => {
          const Icon = item.Icon;

          return (
            <View
              style={{ width }}
              className="flex-1 justify-center gap-6 px-6 py-4"
            >
              <View className="h-20 w-20 items-center justify-center rounded-2xl bg-primary/10">
                <Icon color={colors.primary} size={36} />
              </View>

              <View className="gap-3">
                <AppText
                  variant={
                    SLIDES[activeIndex]?.id === item.id ? "display" : "title"
                  }
                  className="text-ink"
                >
                  {item.title}
                </AppText>
                <AppText className="text-base leading-6 text-ink">
                  {item.body}
                </AppText>
              </View>

              {item.showDisclaimer ? (
                <Card variant="outline">
                  <AppText className="text-base leading-6 text-ink">
                    Important: {DISCLAIMER}
                  </AppText>
                </Card>
              ) : null}
            </View>
          );
        }}
      />

      <View className="gap-5 px-6 pb-6">
        <View className="items-center">
          <AppText variant="caption" className="text-ink">
            {activeIndex + 1} / {SLIDES.length}
          </AppText>
        </View>

        <Button
          label={isLastSlide ? "Get started" : "Next"}
          onPress={handleNext}
          loading={submitting}
        />
      </View>
    </SafeAreaView>
  );
}
