import { useLocalSearchParams } from "expo-router";
import * as Speech from "expo-speech";
import { useState } from "react";
import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";
import twistersJson from "@/data/twisters.json";
import { useRecorder } from "@/hooks/useRecorder";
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
  const recorder = useRecorder();
  const [speaking, setSpeaking] = useState(false);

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
        label={recorder.isRecording ? "Stop recording" : "Record"}
        onPress={() =>
          recorder.isRecording
            ? void recorder.stop()
            : void recorder.start()
        }
      />

      {recorder.error ? (
        <Card variant="outline" className="border-error p-3">
          <AppText className="text-sm text-error">{recorder.error}</AppText>
        </Card>
      ) : null}

      {recorder.uri && !recorder.isRecording ? (
        <Card variant="mint" className="gap-2">
          <AppText variant="sub" className="text-primary">
            Recording captured
          </AppText>
          <AppText className="text-sm text-ink">
            Twister scoring is ready to connect to the server endpoint. Results
            will save with kind=&ldquo;twister&rdquo; and never alter single-word
            sound accuracy or streaks.
          </AppText>
        </Card>
      ) : null}
    </PlaceholderScreen>
  );
}
