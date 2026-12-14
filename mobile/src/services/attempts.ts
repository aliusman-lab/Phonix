import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/services/firebase";
import {
  loadPendingAttempts,
  savePendingAttempts,
  type QueuedAttempt,
} from "@/services/storage";
import { getLocalDateString } from "@/utils/game";
import type { ScoreResult, Word } from "@/types";

export type SaveAttemptInput = {
  localId: string;
  uid: string;
  word: Word;
  result: ScoreResult;
};

export type SaveAttemptOutcome = {
  saved: boolean;
  notice: string | null;
};

// TODO(phase-6): use saved attempts data for progress charts and adaptive difficulty.
export async function saveAttempt({
  localId,
  uid,
  word,
  result,
}: SaveAttemptInput): Promise<SaveAttemptOutcome> {
  const mistakenPhonemes = result.mistakes.map((mistake) => mistake.expected);

  try {
    await addDoc(collection(db, "attempts"), {
      uid,
      wordId: word.id,
      word: word.word,
      targetSound: word.sound,
      score: result.score,
      label: result.label,
      mistakenPhonemes,
      mock: result.mock,
      createdAt: serverTimestamp(),
    });
    return { saved: true, notice: null };
  } catch (err) {
    const reason =
      err instanceof Error ? err.message : "Unable to reach Firestore";
    console.warn(`[Phonix Attempts] Queued attempt locally: ${reason}`);

    const existing = await loadPendingAttempts();
    const nextItem: QueuedAttempt = {
      localId,
      attemptId: localId,
      uid,
      wordId: word.id,
      word: word.word,
      targetSound: word.sound,
      score: result.score,
      label: result.label,
      mistakenPhonemes,
      mock: result.mock,
      localDate: getLocalDateString(),
      queuedAt: new Date().toISOString(),
    };
    const deduped = existing.filter((item) => item.localId !== localId);
    await savePendingAttempts([...deduped, nextItem]);

    return {
      saved: false,
      notice:
        "Could not sync this attempt online right now. It is queued and will retry automatically.",
    };
  }
}

export async function flushPendingAttempts(uid: string): Promise<void> {
  const queued = await loadPendingAttempts();
  if (queued.length === 0) return;

  const remaining: QueuedAttempt[] = [];

  for (const item of queued) {
    if (item.uid !== uid) {
      remaining.push(item);
      continue;
    }

    try {
      await addDoc(collection(db, "attempts"), {
        uid: item.uid,
        wordId: item.wordId,
        word: item.word,
        targetSound: item.targetSound,
        score: item.score,
        label: item.label,
        mistakenPhonemes: item.mistakenPhonemes,
        mock: item.mock,
        createdAt: serverTimestamp(),
      });
    } catch {
      remaining.push(item);
    }
  }

  await savePendingAttempts(remaining);
}
