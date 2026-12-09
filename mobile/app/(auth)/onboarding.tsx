import { router } from "expo-router";
import { AudioLines, Mic, Target } from "lucide-react-native";
import { useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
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
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row items-center justify-between px-6 pt-3">
        <Text className="font-poppins-bold text-lg text-phonix-dark">
          {APP_NAME}
        </Text>
        {!isLastSlide ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void handleFinish()}
            className="min-h-12 justify-center rounded-2xl px-3 active:bg-grey"
          >
            <Text className="font-poppins-medium text-sm text-muted">Skip</Text>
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
              <View className="h-20 w-20 items-center justify-center rounded-2xl bg-phonix-mint">
                <Icon color={colors.phonix.dark} size={36} />
              </View>

              <View className="gap-3">
                <Text className="font-poppins-bold text-3xl leading-10 text-ink">
                  {item.title}
                </Text>
                <Text className="font-poppins text-base leading-6 text-muted">
                  {item.body}
                </Text>
              </View>

              {item.showDisclaimer ? (
                <Card variant="outline">
                  <Text className="font-poppins-semibold text-xs uppercase text-phonix-dark">
                    Important note
                  </Text>
                  <Text className="mt-1 font-poppins text-sm leading-5 text-ink">
                    {DISCLAIMER}
                  </Text>
                </Card>
              ) : null}
            </View>
          );
        }}
      />

      <View className="gap-5 px-6 pb-6">
        <View className="flex-row items-center justify-center gap-2">
          {SLIDES.map((slide, index) => (
            <View
              key={slide.id}
              className={`h-2.5 rounded-full ${
                index === activeIndex ? "w-7 bg-phonix" : "w-2.5 bg-grey"
              }`}
            />
          ))}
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
