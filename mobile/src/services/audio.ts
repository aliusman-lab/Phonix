import { File } from "expo-file-system";
import * as Speech from "expo-speech";
import { useEffect, useState } from "react";
import { getSaveRecordingsPreference } from "@/services/storage";

type SpeakingListener = (speaking: boolean) => void;

let currentSpeaking = false;
const speakingListeners = new Set<SpeakingListener>();
let activePlayerStopper: (() => void) | null = null;

function setSpeakingState(next: boolean): void {
  currentSpeaking = next;
  speakingListeners.forEach((listener) => listener(next));
}

export function registerActivePlayerStopper(stopper: (() => void) | null): void {
  activePlayerStopper = stopper;
}

export function stopActiveAudioPlayback(): void {
  if (activePlayerStopper) {
    activePlayerStopper();
  }
}

export async function stopSpeaking(): Promise<void> {
  try {
    await Speech.stop();
  } catch {
    // Ignore errors when TTS engine has nothing active.
  } finally {
    setSpeakingState(false);
  }
}

export async function speakWord(word: string): Promise<void> {
  const trimmed = word.trim();
  if (!trimmed) return;

  stopActiveAudioPlayback();
  await stopSpeaking();

  setSpeakingState(true);
  Speech.speak(trimmed, {
    language: "en-US",
    rate: 0.85,
    onStart: () => setSpeakingState(true),
    onDone: () => setSpeakingState(false),
    onStopped: () => setSpeakingState(false),
    onError: () => setSpeakingState(false),
  });
}

export function useSpeech() {
  const [isSpeaking, setIsSpeaking] = useState(currentSpeaking);

  useEffect(() => {
    speakingListeners.add(setIsSpeaking);
    return () => {
      speakingListeners.delete(setIsSpeaking);
    };
  }, []);

  return {
    isSpeaking,
    speakWord,
    stopSpeaking,
  };
}

export function deleteRecording(uri: string | null | undefined): void {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Ignore errors if the file is already gone.
  }
}

export async function deleteRecordingIfNotSaved(
  uri: string | null | undefined,
): Promise<void> {
  if (!uri) return;
  const shouldKeep = await getSaveRecordingsPreference();
  if (!shouldKeep) {
    deleteRecording(uri);
  }
}
