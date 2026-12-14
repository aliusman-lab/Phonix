import {
  router,
  useLocalSearchParams,
  usePreventRemove,
} from "expo-router";
import { ArrowLeft, Play, Square, Volume2 } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";
import { LevelBars } from "@/components/practice/LevelBars";
import { MicButton, type MicButtonVisualState } from "@/components/practice/MicButton";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/colors";
import { useAuth } from "@/hooks/useAuth";
import { usePlayer } from "@/hooks/usePlayer";
import { MAX_RECORDING_MS, useRecorder } from "@/hooks/useRecorder";
import { scoreAttempt } from "@/services/api";
import { flushPendingAttempts } from "@/services/attempts";
import {
  deleteRecordingIfNotSaved,
  stopSpeaking,
  useSpeech,
} from "@/services/audio";
import { recordAttempt } from "@/services/progress";
import {
  createLocalAttemptId,
  usePracticeStore,
} from "@/store/usePracticeStore";
import { useProgressStore } from "@/store/useProgressStore";
import { useSessionStore } from "@/store/useSessionStore";
import { pointsFor } from "@/utils/game";
import { formatWordPhonemes } from "@/utils/phonemes";
import { pickNextWord } from "@/utils/practice";
import { getLocalWordById } from "@/utils/words";

const UPLOAD_WAKING_THRESHOLD_MS = 20000;

function formatTimer(ms: number): string {
  const seconds = Math.min(
    Math.ceil(MAX_RECORDING_MS / 1000),
    Math.floor(Math.max(0, ms) / 1000),
  );
  return `0:${String(seconds).padStart(2, "0")}`;
}

export default function PracticeScreen() {
  const { wordId } = useLocalSearchParams<{ wordId?: string | string[] }>();
  const rawWordId = Array.isArray(wordId) ? wordId[0] : wordId;
  const word = useMemo(
    () => (rawWordId ? getLocalWordById(rawWordId) : undefined) ?? pickNextWord(),
    [rawWordId],
  );

  const { user, profile, refreshProfile } = useAuth();
  const progress = useProgressStore((state) => state.progress);
  const sessionId = useSessionStore((state) => state.sessionId);
  const wordQueue = useSessionStore((state) => state.wordQueue);
  const sessionIndex = useSessionStore((state) => state.index);
  const recordWordResult = useSessionStore((state) => state.recordWordResult);
  const endSession = useSessionStore((state) => state.endSession);
  const { isSpeaking, speakWord } = useSpeech();
  const { isPlaying, play, stop: stopPlayback } = usePlayer();
  const recorder = useRecorder();

  const status = usePracticeStore((state) => state.status);
  const recordingUri = usePracticeStore((state) => state.recordingUri);
  const storeError = usePracticeStore((state) => state.error);
  const setWord = usePracticeStore((state) => state.setWord);
  const setStatus = usePracticeStore((state) => state.setStatus);
  const setRecordingUri = usePracticeStore((state) => state.setRecordingUri);
  const setError = usePracticeStore((state) => state.setError);
  const completeScoring = usePracticeStore((state) => state.completeScoring);
  const setAttemptSaveNotice = usePracticeStore(
    (state) => state.setAttemptSaveNotice,
  );
  const resetPractice = usePracticeStore((state) => state.resetPractice);
  const [allowSessionExit, setAllowSessionExit] = useState(false);

  const [slowUploadNotice, setSlowUploadNotice] = useState(false);

  const navigatingToResultRef = useRef(false);
  const latestUriRef = useRef<string | null>(null);
  const latestStatusRef = useRef(status);

  usePreventRemove(
    Boolean(
      sessionId &&
        status !== "done" &&
        status !== "uploading" &&
        !allowSessionExit,
    ),
    ({ repeat }) => {
      Alert.alert(
        "Leave this session?",
        "Your completed attempts are already saved. You can continue this session from Home.",
        [
          { text: "Stay", style: "cancel" },
          {
            text: "Leave",
            onPress: () => {
              setAllowSessionExit(true);
              repeat();
            },
          },
        ],
      );
    },
  );

  useEffect(() => {
    latestUriRef.current = recordingUri;
    latestStatusRef.current = status;
  }, [recordingUri, status]);

  useEffect(() => {
    navigatingToResultRef.current = false;
    setWord(word);
    resetPractice();
  }, [resetPractice, setWord, word]);

  useEffect(() => {
    if (user?.uid) {
      void flushPendingAttempts(user.uid);
    }
  }, [user?.uid]);

  useEffect(() => {
    return () => {
      void stopSpeaking();
      stopPlayback();
      if (
        !navigatingToResultRef.current &&
        latestStatusRef.current !== "done" &&
        latestUriRef.current
      ) {
        void deleteRecordingIfNotSaved(latestUriRef.current);
      }
      if (!navigatingToResultRef.current) {
        usePracticeStore.getState().resetPractice();
      }
    };
  }, [stopPlayback]);

  const isUploading = status === "uploading";
  const hasRecordedClip = Boolean(recordingUri) && !recorder.isRecording;
  const activeError = recorder.error ?? storeError;

  const micVisualState: MicButtonVisualState = recorder.isRecording
    ? "recording"
    : hasRecordedClip
      ? "recorded"
      : "idle";

  async function handleStartRecording() {
    if (isUploading) return;
    stopPlayback();
    setError(null);
    recorder.clearError();

    if (recordingUri) {
      await deleteRecordingIfNotSaved(recordingUri);
      setRecordingUri(null);
    }

    const started = await recorder.start();
    if (started) {
      setStatus("recording");
    }
  }

  async function handleStopRecording() {
    const clip = await recorder.stop();
    if (clip) {
      setRecordingUri(clip.uri);
      setStatus("recorded");
      setError(null);
    } else {
      setRecordingUri(null);
      setStatus("idle");
    }
  }

  function handleMicPress() {
    if (isUploading) return;
    if (recorder.isRecording) {
      void handleStopRecording();
      return;
    }
    void handleStartRecording();
  }

  async function handlePlayMyRecording() {
    if (!recordingUri || isUploading) return;
    if (isPlaying) {
      stopPlayback();
      return;
    }
    await play(recordingUri);
  }

  async function handleCheckPronunciation() {
    if (!recordingUri || isUploading) return;

    await stopSpeaking();
    stopPlayback();
    setStatus("uploading");
    setError(null);
    setSlowUploadNotice(false);

    const wakingTimer = setTimeout(() => {
      setSlowUploadNotice(true);
    }, UPLOAD_WAKING_THRESHOLD_MS);

    try {
      const result = await scoreAttempt(recordingUri, word.id);
      const attemptId = createLocalAttemptId();
      completeScoring(attemptId, result);

      if (user?.uid && profile) {
        void recordAttempt({
          attemptId,
          uid: user.uid,
          word,
          result,
          currentProgress: progress,
          currentUser: profile,
        })
          .then((outcome) => {
            setAttemptSaveNotice(outcome.notice);
            if (sessionId) {
              recordWordResult(
                {
                  wordId: word.id,
                  word: word.word,
                  targetSound: word.sound,
                  score: result.score,
                  label: result.label,
                  pointsEarned: result.mock ? 0 : pointsFor(result.label),
                },
                outcome.newBadgeIds,
              );
            }
            if (outcome.saved) {
              void refreshProfile();
            }
          })
          .catch((saveError: unknown) => {
            setAttemptSaveNotice(
              saveError instanceof Error
                ? saveError.message
                : "This attempt could not be saved.",
            );
          });
      }

      navigatingToResultRef.current = true;
      setAllowSessionExit(true);
      router.replace(`/result/${attemptId}`);
    } catch (err) {
      setStatus("error");
      setError(
        err instanceof Error
          ? err.message
          : "Cannot reach the server. Check your internet and server address.",
      );
    } finally {
      clearTimeout(wakingTimer);
      setSlowUploadNotice(false);
    }
  }

  function handleBack() {
    if (isUploading) return;
    if (sessionId) {
      Alert.alert(
        "Leave session?",
        "Your completed words are already saved.",
        [
          { text: "Stay", style: "cancel" },
          {
            text: "Leave",
            style: "destructive",
            onPress: () => {
              endSession();
              router.back();
            },
          },
        ],
      );
      return;
    }
    router.back();
  }

  return (
    <Screen>
      <View className="flex-row items-center justify-between gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          disabled={isUploading}
          onPress={handleBack}
          className={`min-h-12 flex-row items-center gap-2 rounded-2xl pr-4 active:bg-grey ${
            isUploading ? "opacity-50" : ""
          }`}
        >
          <ArrowLeft color={colors.ink} size={20} />
          <Text className="font-poppins-medium text-base text-ink">Back</Text>
        </Pressable>

        <View className="flex-row items-center gap-2">
          {sessionId && wordQueue.length > 0 ? (
            <Badge label={`${sessionIndex + 1}/${wordQueue.length}`} />
          ) : null}
          <Badge label={word.sound.toUpperCase()} />
          <Badge label={word.level} variant="close" />
        </View>
      </View>

      <View className="items-center gap-2 py-4">
        <Text className="text-center font-poppins-bold text-5xl leading-tight text-ink">
          {word.word}
        </Text>
        <Text className="text-center font-poppins-medium text-base text-muted">
          {formatWordPhonemes(word.phonemes)}
        </Text>
      </View>

      <View className="w-48 self-center">
        <Button
          label={isSpeaking ? "Speaking..." : "Listen"}
          icon={<Volume2 color={colors.phonix.dark} size={18} />}
          variant="secondary"
          disabled={isUploading || recorder.isRecording}
          onPress={() => void speakWord(word.word)}
        />
      </View>

      {recorder.permissionStatus === "undetermined" ? (
        <Card variant="mint" className="gap-3">
          <Text className="font-poppins-semibold text-sm text-phonix-dark">
            Microphone access needed
          </Text>
          <Text className="font-poppins text-sm leading-5 text-ink">
            Phonix uses your microphone to hear how you say each word. Audio is
            only sent when you tap Check.
          </Text>
          <Button
            label="Allow microphone"
            size="small"
            disabled={isUploading}
            onPress={() => void recorder.requestPermission()}
          />
        </Card>
      ) : null}

      {recorder.permissionStatus === "denied" ? (
        <Card variant="outline" className="gap-3 border-error bg-red-50">
          <Text className="font-poppins-semibold text-sm text-error">
            Microphone permission is turned off
          </Text>
          <Text className="font-poppins text-sm leading-5 text-ink">
            Enable microphone access in your device settings so Phonix can hear
            your pronunciation.
          </Text>
          <Button
            label="Open settings"
            size="small"
            onPress={recorder.openSettings}
          />
          {recorder.canAskAgain ? (
            <Button
              label="Try asking again"
              variant="secondary"
              size="small"
              onPress={() => void recorder.requestPermission()}
            />
          ) : null}
        </Card>
      ) : null}

      <Card variant="outline" className="items-center gap-4 py-6">
        <Text
          style={{ fontVariant: ["tabular-nums"] }}
          className="font-poppins-semibold text-base text-ink"
        >
          {formatTimer(recorder.elapsedMs)} / {formatTimer(MAX_RECORDING_MS)}
        </Text>

        <LevelBars level={recorder.level} active={recorder.isRecording} />

        <MicButton
          state={micVisualState}
          disabled={isUploading || recorder.isPermanentlyDenied}
          onPress={handleMicPress}
        />

        {activeError ? (
          <Text className="text-center font-poppins text-sm text-error">
            {activeError}
          </Text>
        ) : null}
      </Card>

      {isUploading ? (
        <Card variant="mint" className="items-center gap-3 py-5">
          <ActivityIndicator size="large" color={colors.phonix.dark} />
          <Text className="font-poppins-semibold text-base text-phonix-dark">
            Listening carefully...
          </Text>
          {slowUploadNotice ? (
            <Text className="text-center font-poppins text-xs leading-5 text-ink">
              Still waiting—the server may be waking up. Thanks for your
              patience.
            </Text>
          ) : null}
        </Card>
      ) : null}

      {hasRecordedClip ? (
        <View className="gap-3">
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button
                label={isPlaying ? "Stop" : "Play my recording"}
                icon={
                  isPlaying ? (
                    <Square
                      color={colors.phonix.dark}
                      fill={colors.phonix.dark}
                      size={14}
                    />
                  ) : (
                    <Play color={colors.phonix.dark} size={16} />
                  )
                }
                variant="secondary"
                size="small"
                disabled={isUploading}
                onPress={() => void handlePlayMyRecording()}
              />
            </View>
            <View className="flex-1">
              <Button
                label="Record again"
                variant="ghost"
                size="small"
                disabled={isUploading}
                onPress={() => void handleStartRecording()}
              />
            </View>
          </View>

          <Button
            label={status === "error" ? "Retry" : "Check"}
            disabled={isUploading}
            onPress={() => void handleCheckPronunciation()}
          />
        </View>
      ) : null}
    </Screen>
  );
}
