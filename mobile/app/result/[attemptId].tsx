import { router, useLocalSearchParams } from "expo-router";
import {
  ArrowLeft,
  CheckCircle2,
  Info,
  Play,
  Square,
  Volume2,
} from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { MistakeItem } from "@/components/practice/MistakeItem";
import { ResultCard } from "@/components/practice/ResultCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/colors";
import { usePlayer } from "@/hooks/usePlayer";
import {
  deleteRecordingIfNotSaved,
  stopSpeaking,
  useSpeech,
} from "@/services/audio";
import { usePracticeStore } from "@/store/usePracticeStore";
import { useSessionStore } from "@/store/useSessionStore";
import { getLocalWordById } from "@/utils/words";
import { pickNextWord } from "@/utils/practice";

export default function ResultScreen() {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const { attemptId } = useLocalSearchParams<{
    attemptId?: string | string[];
  }>();
  const resolvedAttemptId = Array.isArray(attemptId) ? attemptId[0] : attemptId;

  const currentWord = usePracticeStore((state) => state.currentWord);
  const recordingUri = usePracticeStore((state) => state.recordingUri);
  const lastResult = usePracticeStore((state) => state.lastResult);
  const lastAttemptId = usePracticeStore((state) => state.lastAttemptId);
  const attemptSaveNotice = usePracticeStore(
    (state) => state.attemptSaveNotice,
  );
  const resetPractice = usePracticeStore((state) => state.resetPractice);
  const moveToWord = usePracticeStore((state) => state.moveToWord);
  const sessionId = useSessionStore((state) => state.sessionId);
  const advanceQueue = useSessionStore((state) => state.advanceQueue);
  const endSession = useSessionStore((state) => state.endSession);

  const { isSpeaking, speakWord } = useSpeech();
  const { isPlaying, play, stop: stopPlayback } = usePlayer();

  const cleanedUpRef = useRef(false);
  const latestUriRef = useRef<string | null>(recordingUri);

  useEffect(() => {
    latestUriRef.current = recordingUri;
  }, [recordingUri]);

  const cleanupRecording = useCallback(async () => {
    if (cleanedUpRef.current) return;
    cleanedUpRef.current = true;
    await stopSpeaking();
    stopPlayback();
    await deleteRecordingIfNotSaved(latestUriRef.current);
  }, [stopPlayback]);

  useEffect(() => {
    return () => {
      void cleanupRecording();
      usePracticeStore.getState().resetPractice();
    };
  }, [cleanupRecording]);

  const isResultAvailable =
    Boolean(lastResult) &&
    Boolean(currentWord) &&
    (!resolvedAttemptId ||
      !lastAttemptId ||
      resolvedAttemptId === lastAttemptId);

  if (!isResultAvailable || !lastResult || !currentWord) {
    return (
      <Screen>
        <View className="gap-2">
          <AppText variant="title" className="text-ink">
            Practice result
          </AppText>
          <AppText className=" text-base leading-6 text-ink">
            This practice result is no longer available. Start a new word from
            Home to try again.
          </AppText>
        </View>
        <Button
          label="Back to Home"
          onPress={() => router.replace("/(tabs)/home")}
        />
      </Screen>
    );
  }

  async function handleTryAgain() {
    if (!currentWord) return;
    await cleanupRecording();
    resetPractice();
    router.replace(`/practice/${currentWord.id}`);
  }

  async function handleNextWord() {
    if (!currentWord) return;
    await cleanupRecording();
    if (sessionId) {
      const { hasNext, nextWordId } = advanceQueue();
      if (!hasNext || !nextWordId) {
        resetPractice();
        router.replace("/session-summary");
        return;
      }
      const nextWord = getLocalWordById(nextWordId);
      if (!nextWord) {
        Alert.alert("Word unavailable", "This session word is not in the local word list.");
        return;
      }
      moveToWord(nextWord);
      router.replace(`/practice/${nextWord.id}`);
      return;
    }

    const nextWord = pickNextWord(currentWord.id);
    moveToWord(nextWord);
    router.replace(`/practice/${nextWord.id}`);
  }

  async function handleDone() {
    const session = useSessionStore.getState();
    const leave = async () => {
      await cleanupRecording();
      resetPractice();
      if (session.sessionId) {
        endSession();
      }
      router.replace("/(tabs)/home");
    };

    if (session.sessionId) {
      Alert.alert(
        "Leave this session?",
        "Your completed attempts are already saved. Leaving will end this session.",
        [
          { text: "Stay", style: "cancel" },
          { text: "Leave", onPress: () => void leave() },
        ],
      );
      return;
    }
    await leave();
  }

  function handlePlayMine() {
    if (!recordingUri) return;
    if (isPlaying) {
      stopPlayback();
      return;
    }
    void play(recordingUri);
  }

  return (
    <Screen>
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to Home"
          onPress={() => void handleDone()}
          className="min-h-12 flex-row items-center gap-2 rounded-2xl pr-4 active:bg-primary/10"
        >
          <ArrowLeft color={colors.ink} size={20} />
          <AppText className=" text-base text-ink">Back</AppText>
        </Pressable>

        {lastResult.mock ? (
          <Badge
            label="Demo scoring"
            icon={<Info color={colors.primary} size={18} />}
          />
        ) : null}
      </View>

      <ResultCard result={lastResult} />

      {lastResult.mock ? (
        <Card variant="outline" className="flex-row items-center gap-3 p-4">
          <Info color={colors.primary} size={18} />
          <AppText className="flex-1  text-xs leading-5 text-ink">
            Scoring is in demo mode. Real AI sound analysis arrives in a later
            update.
          </AppText>
        </Card>
      ) : null}

      {lastResult.warnings && lastResult.warnings.length > 0 ? (
        <Card variant="outline" className="gap-2 p-4">
          {lastResult.warnings.map((warning) => {
            const messages: Record<string, string> = {
              no_speech:
                "We could not hear you. Move closer and try again in a quiet place.",
              too_quiet: "The recording was quiet. Move closer and try again.",
              clipped: "Too loud, hold the phone a little further away.",
              too_short: "The recording was too short. Say the whole word clearly.",
            };
            return (
              <AppText key={warning} className=" text-sm leading-5 text-ink">
                {messages[warning] ?? warning}
              </AppText>
            );
          })}
        </Card>
      ) : null}

      {!lastResult.mock ? (
        <View className="gap-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={detailsOpen ? "Hide details" : "Show details"}
            onPress={() => setDetailsOpen((open) => !open)}
            className="min-h-12 justify-center rounded-2xl border border-soft/40 px-4 active:bg-primary/10"
          >
            <AppText className=" text-sm text-ink">
              {detailsOpen ? "Hide details" : "Details"}
            </AppText>
          </Pressable>
          {detailsOpen ? (
            <Card variant="outline" className="gap-3 p-4">
              <AppText className=" text-sm text-ink">
                We heard: {lastResult.transcript || "Nothing clear"}
              </AppText>
              <AppText className=" text-sm text-ink">
                Expected sounds: {lastResult.details?.expectedIpa.join(" ") || "-"}
              </AppText>
              <AppText className=" text-sm text-ink">
                Heard sounds: {lastResult.details?.spokenIpa.join(" ") || "-"}
              </AppText>
              <AppText className=" text-sm text-ink">
                Score: {lastResult.score}/100
              </AppText>
            </Card>
          ) : null}
        </View>
      ) : null}

      {attemptSaveNotice ? (
        <Card variant="outline" className="border-soft/40 p-4">
          <AppText variant="caption" className="text-ink">
            {attemptSaveNotice}
          </AppText>
        </Card>
      ) : null}

      <View className="gap-3">
        <AppText variant="sub" className="text-ink">
          Listen and compare
        </AppText>
        <View className="flex-row gap-3">
          <View className="flex-1">
            <Button
              label={isSpeaking ? "Speaking..." : "Correct pronunciation"}
              icon={<Volume2 color={colors.primary} size={16} />}
              variant="secondary"
              size="small"
              className="px-3"
              onPress={() => void speakWord(lastResult.word)}
            />
          </View>
          <View className="flex-1">
            <Button
              label={isPlaying ? "Stop" : "My recording"}
              icon={
                isPlaying ? (
                  <Square
                    color={colors.primary}
                    fill={colors.primary}
                    size={14}
                  />
                ) : (
                  <Play color={colors.primary} size={16} />
                )
              }
              variant="secondary"
              size="small"
              disabled={!recordingUri}
              onPress={handlePlayMine}
            />
          </View>
        </View>
      </View>

      <View className="gap-3">
        <AppText variant="sub" className="text-ink">
          Sound feedback
        </AppText>
        {lastResult.mistakes.length === 0 ? (
          <Card variant="mint" className="flex-row items-center gap-3">
            <CheckCircle2 color={colors.correct} size={22} />
            <AppText className="flex-1 text-base leading-6 text-correct">
              Great job! Every sound in &ldquo;{lastResult.word}&rdquo; matched
              clearly.
            </AppText>
          </Card>
        ) : (
          lastResult.mistakes.map((mistake, index) => (
            <MistakeItem
              key={`${mistake.expected}-${mistake.spoken}-${index}`}
              mistake={mistake}
            />
          ))
        )}
      </View>

      <View className="gap-3 pt-1">
        <Button
          label="Next word"
          onPress={() => void handleNextWord()}
        />
        <Button
          label="Try again"
          variant="secondary"
          onPress={() => void handleTryAgain()}
        />
        <Button
          label="Done"
          variant="ghost"
          onPress={() => void handleDone()}
        />
      </View>
    </Screen>
  );
}
