import {
  AudioQuality,
  getRecordingPermissionsAsync,
  IOSOutputFormat,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
  type RecordingOptions,
} from "expo-audio";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Linking } from "react-native";
import {
  deleteRecording,
  stopActiveAudioPlayback,
  stopSpeaking,
} from "@/services/audio";

export type MicPermissionStatus = "undetermined" | "granted" | "denied";

export type RecordedClip = {
  uri: string;
  durationMs: number;
};

export const MAX_RECORDING_MS = 5000;
const MIN_RECORDING_MS = 400;

export const SPEECH_RECORDING_OPTIONS: RecordingOptions = {
  isMeteringEnabled: true,
  extension: ".m4a",
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 32000,
  android: {
    outputFormat: "mpeg4",
    audioEncoder: "aac",
    sampleRate: 16000,
    audioSource: "mic",
  },
  ios: {
    outputFormat: IOSOutputFormat.MPEG4AAC,
    audioQuality: AudioQuality.HIGH,
    sampleRate: 16000,
  },
  web: {
    mimeType: "audio/webm",
    bitsPerSecond: 64000,
  },
};

function normalizeMetering(
  metering: number | undefined,
  isRecording: boolean,
  elapsedMs: number,
): number {
  if (!isRecording) return 0;

  if (typeof metering === "number" && Number.isFinite(metering)) {
    const normalized = (metering + 55) / 55;
    return Math.max(0.08, Math.min(1, normalized));
  }

  // Fallback pulse when a device/platform does not report metering dBFS.
  return 0.35 + 0.35 * Math.abs(Math.sin(elapsedMs / 180));
}

export function useRecorder(maxRecordingMs: number = MAX_RECORDING_MS) {
  const recorder = useAudioRecorder(SPEECH_RECORDING_OPTIONS);
  const recorderState = useAudioRecorderState(recorder, 80);

  const [permissionStatus, setPermissionStatus] =
    useState<MicPermissionStatus>("undetermined");
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [uri, setUri] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const isRecordingRef = useRef(false);
  const isStoppingRef = useRef(false);
  const startedAtRef = useRef<number>(0);
  const maxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearMaxTimer = useCallback(() => {
    if (maxTimerRef.current) {
      clearTimeout(maxTimerRef.current);
      maxTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    getRecordingPermissionsAsync()
      .then((res) => {
        if (cancelled) return;
        setPermissionStatus(res.status);
        setCanAskAgain(res.canAskAgain);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    const res = await requestRecordingPermissionsAsync();
    setPermissionStatus(res.status);
    setCanAskAgain(res.canAskAgain);
    return res.granted;
  }, []);

  const openSettings = useCallback(() => {
    void Linking.openSettings();
  }, []);

  const stop = useCallback(async (): Promise<RecordedClip | null> => {
    if (!isRecordingRef.current || isStoppingRef.current) {
      return null;
    }

    isStoppingRef.current = true;
    clearMaxTimer();

    const fallbackElapsed = Date.now() - startedAtRef.current;
    const measuredMs = Math.max(
      recorder.getStatus().durationMillis,
      fallbackElapsed,
    );

    try {
      await recorder.stop();
    } catch {
      // Ignore stop error if native recorder already stopped at max duration.
    }

    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
      interruptionMode: "doNotMix",
    }).catch(() => undefined);

    isRecordingRef.current = false;
    isStoppingRef.current = false;
    setIsRecording(false);

    const recordedUri = recorder.uri;
    if (!recordedUri || measuredMs < MIN_RECORDING_MS) {
      deleteRecording(recordedUri);
      setUri(null);
      setDurationMs(0);
      setError("Too short, try again");
      return null;
    }

    const clampedDuration = Math.min(maxRecordingMs, measuredMs);
    setUri(recordedUri);
    setDurationMs(clampedDuration);
    setError(null);
    return { uri: recordedUri, durationMs: clampedDuration };
  }, [clearMaxTimer, maxRecordingMs, recorder]);

  const stopRef = useRef(stop);
  useEffect(() => {
    stopRef.current = stop;
  }, [stop]);

  const cancel = useCallback(async (): Promise<void> => {
    clearMaxTimer();
    if (isRecordingRef.current) {
      isRecordingRef.current = false;
      setIsRecording(false);
      try {
        await recorder.stop();
      } catch {
        // Ignore stop errors during cancellation.
      }
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
        interruptionMode: "doNotMix",
      }).catch(() => undefined);
    }

    const currentUri = recorder.uri ?? uri;
    deleteRecording(currentUri);
    setUri(null);
    setDurationMs(0);
    setError(null);
  }, [clearMaxTimer, recorder, uri]);

  const start = useCallback(async (): Promise<boolean> => {
    if (isRecordingRef.current || isStoppingRef.current) {
      return false;
    }

    setError(null);

    const currentPerm = await getRecordingPermissionsAsync();
    setPermissionStatus(currentPerm.status);
    setCanAskAgain(currentPerm.canAskAgain);

    let granted = currentPerm.granted;
    if (!granted) {
      if (!currentPerm.canAskAgain && currentPerm.status === "denied") {
        return false;
      }
      granted = await requestPermission();
      if (!granted) {
        return false;
      }
    }

    await stopSpeaking();
    stopActiveAudioPlayback();

    await setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
      interruptionMode: "doNotMix",
    });

    await recorder.prepareToRecordAsync();
    startedAtRef.current = Date.now();
    isRecordingRef.current = true;
    setIsRecording(true);
    setUri(null);
    setDurationMs(0);

    recorder.record({ forDuration: maxRecordingMs / 1000 });

    clearMaxTimer();
    maxTimerRef.current = setTimeout(() => {
      void stopRef.current();
    }, maxRecordingMs);

    return true;
  }, [clearMaxTimer, maxRecordingMs, recorder, requestPermission]);

  // Auto-stop if native duration reaches 5 seconds slightly before the JS timer.
  useEffect(() => {
    if (isRecording && recorderState.durationMillis >= maxRecordingMs) {
      void stopRef.current();
    }
  }, [isRecording, maxRecordingMs, recorderState.durationMillis]);

  // Cancel active recording if the app moves to the background or unmounts.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active" && isRecordingRef.current) {
        void cancel();
      }
    });

    return () => {
      subscription.remove();
      clearMaxTimer();
      if (isRecordingRef.current) {
        isRecordingRef.current = false;
        void recorder.stop().catch(() => undefined);
      }
    };
  }, [cancel, clearMaxTimer, recorder]);

  const elapsedMs = isRecording
    ? Math.min(maxRecordingMs, recorderState.durationMillis)
    : durationMs;
  const level = normalizeMetering(
    recorderState.metering,
    isRecording,
    elapsedMs,
  );

  return {
    permissionStatus,
    canAskAgain,
    isPermanentlyDenied: permissionStatus === "denied" && !canAskAgain,
    isRecording,
    elapsedMs,
    level,
    uri,
    durationMs,
    error,
    requestPermission,
    openSettings,
    start,
    stop,
    cancel,
    clearError: () => setError(null),
  };
}
