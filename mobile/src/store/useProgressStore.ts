import { create } from "zustand";
import {
  createEmptyProgress,
  getCachedProgress,
  subscribeProgress,
} from "@/services/progress";
import type { UserProgress } from "@/types";

type ProgressState = {
  progress: UserProgress;
  loading: boolean;
  offline: boolean;
  startListener: (uid: string) => () => void;
  setProgress: (progress: UserProgress) => void;
  clear: () => void;
};

export const useProgressStore = create<ProgressState>((set) => ({
  progress: createEmptyProgress(),
  loading: true,
  offline: false,

  startListener: (uid: string) => {
    set({ loading: true });
    void getCachedProgress(uid).then((cached) => {
      if (cached) {
        set({ progress: cached, loading: false });
      }
    });

    const unsub = subscribeProgress(
      uid,
      (progress) => {
        set({ progress, loading: false, offline: false });
      },
      () => {
        set({ loading: false, offline: true });
      },
    );

    return unsub;
  },

  setProgress: (progress) => set({ progress }),

  clear: () =>
    set({
      progress: createEmptyProgress(),
      loading: false,
      offline: false,
    }),
}));
