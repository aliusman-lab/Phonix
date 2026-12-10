import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
} from "expo-audio";
import { useCallback, useEffect, useRef } from "react";
import {
  registerActivePlayerStopper,
  stopActiveAudioPlayback,
  stopSpeaking,
} from "@/services/audio";

export function usePlayer() {
  const player = useAudioPlayer(null, { updateInterval: 100 });
  const status = useAudioPlayerStatus(player);
  const loadedUriRef = useRef<string | null>(null);
  const stopRef = useRef<() => void>(() => {});

  const stop = useCallback(() => {
    try {
      player.pause();
      void player.seekTo(0);
    } catch {
      // Ignore if player has not loaded a source yet.
    }
  }, [player]);

  useEffect(() => {
    stopRef.current = stop;
  }, [stop]);

  useEffect(() => {
    return () => {
      stopRef.current();
      registerActivePlayerStopper(null);
    };
  }, []);

  const play = useCallback(
    async (uri: string) => {
      if (!uri) return;

      await stopSpeaking();
      stopActiveAudioPlayback();

      registerActivePlayerStopper(() => {
        stopRef.current();
      });

      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
        interruptionMode: "doNotMix",
      });

      if (loadedUriRef.current !== uri) {
        player.replace(uri);
        loadedUriRef.current = uri;
      }

      await player.seekTo(0);
      player.play();
    },
    [player],
  );

  return {
    isPlaying: status.playing,
    play,
    stop,
  };
}
