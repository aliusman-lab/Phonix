import { useLocalSearchParams } from "expo-router";
import * as Speech from "expo-speech";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";
import twistersJson from "@/data/twisters.json";
import { useRecorder } from "@/hooks/useRecorder";
import { scoreTwister } from "@/services/api";
import { saveTwisterResult } from "@/services/progress";
import { useAuth } from "@/hooks/useAuth";
import type { TwisterScoreResult } from "@/types";
import type { SoundId, WordLevel } from "@/types";

type TwisterItem = {
  id: string;
  text: string;
  level: WordLevel;
  targetSounds: SoundId[];
};

const TWISTERS = twistersJson as TwisterItem[];

export default function TwisterPracticeScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const twister = TWISTERS.find((t) => t.id === id) ?? TWISTERS[0];
  const { user } = useAuth();
  const recorder = useRecorder(12000);
  const [speaking, setSpeaking] = useState(false);
  const [result, setResult] = useState<TwisterScoreResult | null>(null);
  const [scoring, setScoring] = useState(false);
  const [scoreError, setScoreError] = useState<string | null>(null);

  function handleListenSlowly() {
    void Speech.stop();
    setSpeaking(true);
    Speech.speak(twister.text, {
      language: "en-US",
      rate: 0.65,
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  }

  async function handleStop() {
    const clip = await recorder.stop();
    if (!clip) return;
    setScoring(true);
    setScoreError(null);
    try {
      const nextResult = await scoreTwister(clip.uri, twister.id);
      setResult(nextResult);
      if (user?.uid) {
        await saveTwisterResult({
          uid: user.uid,
          twisterId: twister.id,
          score: nextResult.score,
          label: nextResult.label,
          words: nextResult.words,
        });
      }
    } catch (error) {
      setScoreError(error instanceof Error ? error.message : "Could not score recording.");
    } finally {
      setScoring(false);
    }
  }

  function speakWord(word: string) {
    void Speech.stop();
    Speech.speak(word, { language: "en-US", rate: 0.55 });
  }

  return (
    <PlaceholderScreen
      title="Tongue twister"
      description="Listen slowly, then read the line clearly at your own pace."
      showBack
    >
      <Card variant="outline" className="gap-4">
        <AppText variant="heading" className="text-ink">
          {twister.text}
        </AppText>
        <View className="flex-row flex-wrap gap-2">
          <Badge label={twister.level} variant="close" />
          {twister.targetSounds.map((sound) => (
            <Badge key={sound} label={sound.toUpperCase()} />
          ))}
        </View>
      </Card>

      <Button
        label={speaking ? "Speaking..." : "Listen slowly"}
        variant="secondary"
        onPress={handleListenSlowly}
      />

      <Button
        label={
          recorder.isRecording
            ? "Stop recording"
            : scoring
              ? "Scoring..."
              : "Record"
        }
        disabled={scoring}
        onPress={() =>
          recorder.isRecording
            ? void handleStop()
            : void recorder.start()
        }
      />

      {recorder.error ? (
        <Card variant="outline" className="border-error p-3">
          <AppText className="text-sm text-error">{recorder.error}</AppText>
        </Card>
      ) : null}

      {scoreError ? (
        <Card variant="mint" className="gap-2">
          <AppText className="text-sm text-error">{scoreError}</AppText>
          <Button
            label="Retry"
            variant="secondary"
            size="small"
            onPress={() => recorder.uri && void scoreTwister(recorder.uri, twister.id).then(setResult).catch((error: unknown) => setScoreError(error instanceof Error ? error.message : "Could not score recording."))}
          />
        </Card>
      ) : null}

      {result ? (
        <Card variant="mint" className="gap-3">
          <AppText variant="sub" className="text-primary">
            {result.score}% · {result.label.replace("_", " ")}
          </AppText>
          {result.warnings.length > 0 ? (
            <AppText className="text-sm text-error">
              {result.warnings.includes("audio_may_be_cut_short")
                ? "The recording may have been cut short."
                : result.warnings.join(", ")}
            </AppText>
          ) : null}
          <View className="flex-row flex-wrap gap-2">
            {result.words.map((word) => (
              <Pressable
                key={`${word.word}-${word.status}`}
                onPress={() => speakWord(word.word)}
                accessibilityRole="button"
              >
                <AppText
                  className={
                    word.status === "clear"
                      ? "text-primary"
                      : "text-error underline"
                  }
                >
                  {word.word}
                </AppText>
              </Pressable>
            ))}
          </View>
        </Card>
      ) : null}
    </PlaceholderScreen>
  );
}
