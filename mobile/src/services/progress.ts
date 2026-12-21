import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "@/services/firebase";
import type {
  Attempt,
  DailyProgress,
  ScoreLabel,
  ScoreResult,
  SessionSummary,
  SoundId,
  SoundProgress,
  UserProfile,
  UserProgress,
  Word,
  WordProgress,
} from "@/types";
import { evaluateBadges } from "@/utils/badges";
import {
  DEFAULT_DAILY_GOAL,
  getLocalDateString,
  levelFromPoints,
  pointsFor,
  updateStreak,
} from "@/utils/game";

const PROGRESS_CACHE_PREFIX = "phonix:cachedProgress:";
const ATTEMPTS_CACHE_PREFIX = "phonix:cachedAttempts:";
const PENDING_WRITES_KEY = "phonix:pendingProgressWrites";

export function createEmptyProgress(): UserProgress {
  return {
    totals: {
      attempts: 0,
      correct: 0,
      close: 0,
      tryAgain: 0,
      scoreSum: 0,
      points: 0,
    },
    sounds: {},
    words: {},
    daily: {},
    updatedAt: null,
  };
}

function parseTimestamp(value: unknown): string | null {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === "string") return value;
  return null;
}

function parseProgressDoc(data: Record<string, unknown>): UserProgress {
  const rawTotals = (data.totals ?? {}) as Record<string, unknown>;
  const rawSounds = (data.sounds ?? {}) as Record<string, Record<string, unknown>>;
  const rawWords = (data.words ?? {}) as Record<string, Record<string, unknown>>;
  const rawDaily = (data.daily ?? {}) as Record<string, Record<string, unknown>>;

  const sounds: Partial<Record<SoundId, SoundProgress>> = {};
  for (const [k, v] of Object.entries(rawSounds)) {
    sounds[k as SoundId] = {
      attempts: Number(v.attempts ?? 0),
      correct: Number(v.correct ?? 0),
      close: Number(v.close ?? 0),
      tryAgain: Number(v.tryAgain ?? 0),
      scoreSum: Number(v.scoreSum ?? 0),
      lastPracticedAt: parseTimestamp(v.lastPracticedAt),
    };
  }

  const words: Record<string, WordProgress> = {};
  for (const [k, v] of Object.entries(rawWords)) {
    words[k] = {
      attempts: Number(v.attempts ?? 0),
      bestScore: Number(v.bestScore ?? 0),
      lastScore: Number(v.lastScore ?? 0),
      lastLabel: (v.lastLabel as ScoreLabel) ?? "try_again",
      lastAt: typeof v.lastAt === "string" ? v.lastAt : new Date().toISOString(),
    };
  }

  const daily: Record<string, DailyProgress> = {};
  for (const [k, v] of Object.entries(rawDaily)) {
    daily[k] = {
      attempts: Number(v.attempts ?? 0),
      correct: Number(v.correct ?? 0),
      scoreSum: Number(v.scoreSum ?? 0),
    };
  }

  return {
    totals: {
      attempts: Number(rawTotals.attempts ?? 0),
      correct: Number(rawTotals.correct ?? 0),
      close: Number(rawTotals.close ?? 0),
      tryAgain: Number(rawTotals.tryAgain ?? 0),
      scoreSum: Number(rawTotals.scoreSum ?? 0),
      points: Number(rawTotals.points ?? 0),
    },
    sounds,
    words,
    daily,
    updatedAt: parseTimestamp(data.updatedAt),
  };
}

export async function getCachedProgress(uid: string): Promise<UserProgress | null> {
  try {
    const raw = await AsyncStorage.getItem(`${PROGRESS_CACHE_PREFIX}${uid}`);
    return raw ? (JSON.parse(raw) as UserProgress) : null;
  } catch {
    return null;
  }
}

async function setCachedProgress(uid: string, progress: UserProgress): Promise<void> {
  try {
    await AsyncStorage.setItem(
      `${PROGRESS_CACHE_PREFIX}${uid}`,
      JSON.stringify(progress),
    );
  } catch {
    // Ignore cache write errors.
  }
}

export async function getProgress(uid: string): Promise<UserProgress> {
  const snap = await getDoc(doc(db, "progress", uid));
  if (!snap.exists()) {
    return createEmptyProgress();
  }
  const parsed = parseProgressDoc(snap.data() as Record<string, unknown>);
  await setCachedProgress(uid, parsed);
  return parsed;
}

export function subscribeProgress(
  uid: string,
  onData: (progress: UserProgress) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, "progress", uid),
    (snap) => {
      const parsed = snap.exists()
        ? parseProgressDoc(snap.data() as Record<string, unknown>)
        : createEmptyProgress();
      void setCachedProgress(uid, parsed);
      onData(parsed);
    },
    (err) => {
      onError?.(err);
    },
  );
}

type PendingProgressWrite = {
  attemptId: string;
  uid: string;
  word: Word;
  result: ScoreResult;
  localDate: string;
  createdAtIso: string;
  sessionSummary?: Pick<SessionSummary, "correctCount">;
};

async function loadPendingWrites(): Promise<PendingProgressWrite[]> {
  try {
    const raw = await AsyncStorage.getItem(PENDING_WRITES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PendingProgressWrite[]) : [];
  } catch {
    return [];
  }
}

async function savePendingWrites(items: PendingProgressWrite[]): Promise<void> {
  try {
    if (items.length === 0) {
      await AsyncStorage.removeItem(PENDING_WRITES_KEY);
    } else {
      await AsyncStorage.setItem(PENDING_WRITES_KEY, JSON.stringify(items));
    }
  } catch {
    // Ignore storage failures.
  }
}

function trimRecentWords(
  words: Record<string, WordProgress>,
  maxCount = 150,
): Record<string, WordProgress> {
  const entries = Object.entries(words);
  if (entries.length <= maxCount) return words;
  entries.sort((a, b) => b[1].lastAt.localeCompare(a[1].lastAt));
  return Object.fromEntries(entries.slice(0, maxCount));
}

function trimRecentDays(
  daily: Record<string, DailyProgress>,
  maxDays = 90,
): Record<string, DailyProgress> {
  const entries = Object.entries(daily);
  if (entries.length <= maxDays) return daily;
  entries.sort((a, b) => b[0].localeCompare(a[0]));
  return Object.fromEntries(entries.slice(0, maxDays));
}

async function commitAttemptAtomic(
  payload: PendingProgressWrite,
  currentProgress: UserProgress,
  currentUser: Pick<
    UserProfile,
    "points" | "level" | "streak" | "bestStreak" | "lastPracticeDate" | "dailyGoal" | "badges"
  >,
): Promise<{ newBadgeIds: string[]; nextProgress: UserProgress }> {
  const { attemptId, uid, word, result, localDate, createdAtIso, sessionSummary } =
    payload;

  const batch = writeBatch(db);
  const attemptRef = doc(db, "attempts", attemptId);
  const progressRef = doc(db, "progress", uid);
  const userRef = doc(db, "users", uid);

  batch.set(attemptRef, {
    uid,
    wordId: word.id,
    word: word.word,
    targetSound: word.sound,
    score: result.score,
    label: result.label,
    mistakenPhonemes: result.mistakes.map((m) => m.expected),
    mock: result.mock,
    createdAt: serverTimestamp(),
  });

  if (result.mock) {
    await batch.commit();
    return { newBadgeIds: [], nextProgress: currentProgress };
  }

  const earnedPoints = pointsFor(result.label);
  const isCorrect = result.label === "correct" ? 1 : 0;
  const isClose = result.label === "close" ? 1 : 0;
  const isTryAgain = result.label === "try_again" ? 1 : 0;

  const prevWord = currentProgress.words[word.id];
  const updatedWord: WordProgress = {
    attempts: (prevWord?.attempts ?? 0) + 1,
    bestScore: Math.max(prevWord?.bestScore ?? 0, result.score),
    lastScore: result.score,
    lastLabel: result.label,
    lastAt: createdAtIso,
  };

  const trimmedWords = trimRecentWords({
    ...currentProgress.words,
    [word.id]: updatedWord,
  });

  const prevDaily = currentProgress.daily[localDate];
  const updatedDaily = trimRecentDays({
    ...currentProgress.daily,
    [localDate]: {
      attempts: (prevDaily?.attempts ?? 0) + 1,
      correct: (prevDaily?.correct ?? 0) + isCorrect,
      scoreSum: (prevDaily?.scoreSum ?? 0) + result.score,
    },
  });

  const prevSound = currentProgress.sounds[word.sound];
  const nextProgress: UserProgress = {
    totals: {
      attempts: currentProgress.totals.attempts + 1,
      correct: currentProgress.totals.correct + isCorrect,
      close: currentProgress.totals.close + isClose,
      tryAgain: currentProgress.totals.tryAgain + isTryAgain,
      scoreSum: currentProgress.totals.scoreSum + result.score,
      points: currentProgress.totals.points + earnedPoints,
    },
    sounds: {
      ...currentProgress.sounds,
      [word.sound]: {
        attempts: (prevSound?.attempts ?? 0) + 1,
        correct: (prevSound?.correct ?? 0) + isCorrect,
        close: (prevSound?.close ?? 0) + isClose,
        tryAgain: (prevSound?.tryAgain ?? 0) + isTryAgain,
        scoreSum: (prevSound?.scoreSum ?? 0) + result.score,
        lastPracticedAt: createdAtIso,
      },
    },
    words: trimmedWords,
    daily: updatedDaily,
    updatedAt: createdAtIso,
  };

  const nextPoints = currentUser.points + earnedPoints;
  const nextLevel = levelFromPoints(nextPoints);
  const streakInfo = updateStreak(
    currentUser.lastPracticeDate,
    localDate,
    currentUser.streak,
    currentUser.bestStreak,
  );

  const newBadgeIds = evaluateBadges(
    nextProgress,
    {
      streak: streakInfo.streak,
      bestStreak: streakInfo.bestStreak,
      dailyGoal: currentUser.dailyGoal,
      badges: currentUser.badges,
    },
    sessionSummary,
    localDate,
  );

  const badgeUpdates: Record<string, string> = {};
  for (const badgeId of newBadgeIds) {
    badgeUpdates[`badges.${badgeId}`] = createdAtIso;
  }

  batch.set(
    progressRef,
    {
      totals: {
        attempts: increment(1),
        correct: increment(isCorrect),
        close: increment(isClose),
        tryAgain: increment(isTryAgain),
        scoreSum: increment(result.score),
        points: increment(earnedPoints),
      },
      sounds: {
        [word.sound]: {
          attempts: increment(1),
          correct: increment(isCorrect),
          close: increment(isClose),
          tryAgain: increment(isTryAgain),
          scoreSum: increment(result.score),
          lastPracticedAt: createdAtIso,
        },
      },
      words: trimmedWords,
      daily: updatedDaily,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  batch.set(
    userRef,
    {
      points: increment(earnedPoints),
      level: nextLevel,
      streak: streakInfo.streak,
      bestStreak: streakInfo.bestStreak,
      lastPracticeDate: streakInfo.lastPracticeDate,
      ...badgeUpdates,
    },
    { merge: true },
  );

  await batch.commit();
  await setCachedProgress(uid, nextProgress);
  return { newBadgeIds, nextProgress };
}

export async function recordAttempt(params: {
  attemptId: string;
  uid: string;
  word: Word;
  result: ScoreResult;
  currentProgress: UserProgress;
  currentUser: Pick<
    UserProfile,
    "points" | "level" | "streak" | "bestStreak" | "lastPracticeDate" | "dailyGoal" | "badges"
  >;
  sessionSummary?: Pick<SessionSummary, "correctCount">;
}): Promise<{
  saved: boolean;
  notice: string | null;
  newBadgeIds: string[];
  nextProgress: UserProgress;
}> {
  const payload: PendingProgressWrite = {
    attemptId: params.attemptId,
    uid: params.uid,
    word: params.word,
    result: params.result,
    localDate: getLocalDateString(),
    createdAtIso: new Date().toISOString(),
    sessionSummary: params.sessionSummary,
  };

  try {
    const res = await commitAttemptAtomic(
      payload,
      params.currentProgress,
      params.currentUser,
    );
    return { saved: true, notice: null, ...res };
  } catch {
    const existing = await loadPendingWrites();
    const deduped = existing.filter((w) => w.attemptId !== payload.attemptId);
    await savePendingWrites([...deduped, payload]);
    return {
      saved: false,
      notice:
        "Saved offline. Your progress will sync automatically when connected.",
      newBadgeIds: [],
      nextProgress: params.currentProgress,
    };
  }
}

export async function flushPendingProgressWrites(
  uid: string,
  currentUser: Pick<
    UserProfile,
    "points" | "level" | "streak" | "bestStreak" | "lastPracticeDate" | "dailyGoal" | "badges"
  >,
): Promise<number> {
  const queued = await loadPendingWrites();
  if (queued.length === 0) return 0;

  let progress = (await getCachedProgress(uid)) ?? createEmptyProgress();
  const remaining: PendingProgressWrite[] = [];
  let synced = 0;

  for (const item of queued) {
    if (item.uid !== uid) {
      remaining.push(item);
      continue;
    }

    try {
      // Idempotency check: skip if this attemptId was already committed.
      const existingAttempt = await getDoc(doc(db, "attempts", item.attemptId));
      if (existingAttempt.exists()) {
        synced += 1;
        continue;
      }

      const res = await commitAttemptAtomic(item, progress, currentUser);
      progress = res.nextProgress;
      synced += 1;
    } catch {
      remaining.push(item);
    }
  }

  await savePendingWrites(remaining);
  return synced;
}

export async function updateDailyGoal(uid: string, goal: number): Promise<void> {
  await updateDoc(doc(db, "users", uid), {
    dailyGoal: goal,
  });
}

export async function resetUserProgress(uid: string): Promise<void> {
  const empty = createEmptyProgress();
  const batch = writeBatch(db);
  batch.set(doc(db, "progress", uid), {
    ...empty,
    updatedAt: serverTimestamp(),
  });
  batch.set(
    doc(db, "users", uid),
    {
      points: 0,
      level: 1,
      streak: 0,
      bestStreak: 0,
      lastPracticeDate: null,
      dailyGoal: DEFAULT_DAILY_GOAL,
      badges: {},
    },
    { merge: true },
  );
  await batch.commit();
  await setCachedProgress(uid, empty);
}

export async function getCachedRecentAttempts(uid: string): Promise<Attempt[]> {
  try {
    const raw = await AsyncStorage.getItem(`${ATTEMPTS_CACHE_PREFIX}${uid}`);
    return raw ? (JSON.parse(raw) as Attempt[]) : [];
  } catch {
    return [];
  }
}

export async function fetchRecentAttempts(
  uid: string,
  maxItems = 20,
): Promise<Attempt[]> {
  try {
    const q = query(
      collection(db, "attempts"),
      where("uid", "==", uid),
      orderBy("createdAt", "desc"),
      limit(maxItems),
    );
    const snap = await getDoc(doc(db, "users", uid));
    void snap;
    const querySnap = await getDocs(q);
    const items: Attempt[] = querySnap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        wordId: String(data.wordId ?? ""),
        word: typeof data.word === "string" ? data.word : undefined,
        targetSound: data.targetSound as SoundId | undefined,
        userId: String(data.uid ?? uid),
        result: {
          word: String(data.word ?? ""),
          transcript: String(data.word ?? ""),
          targetPhonemes: [],
          spokenPhonemes: [],
          score: Number(data.score ?? 0),
          label: (data.label as ScoreLabel) ?? "try_again",
          mistakes: [],
          processingMs: 0,
          mock: Boolean(data.mock),
        },
        createdAt: parseTimestamp(data.createdAt) ?? new Date().toISOString(),
      };
    });
    await AsyncStorage.setItem(
      `${ATTEMPTS_CACHE_PREFIX}${uid}`,
      JSON.stringify(items),
    );
    return items;
  } catch {
    return getCachedRecentAttempts(uid);
  }
}

export async function fetchLearnerAttempts(
  uid: string,
  maxItems = 20,
): Promise<Attempt[]> {
  const q = query(
    collection(db, "attempts"),
    where("uid", "==", uid),
    orderBy("createdAt", "desc"),
    limit(maxItems),
  );
  const snap = await getDocs(q);
  const items: Attempt[] = snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      wordId: String(data.wordId ?? ""),
      word: typeof data.word === "string" ? data.word : undefined,
      targetSound: data.targetSound as SoundId | undefined,
      userId: String(data.uid ?? uid),
      result: {
        word: String(data.word ?? ""),
        transcript: String(data.word ?? ""),
        targetPhonemes: [],
        spokenPhonemes: [],
        score: Number(data.score ?? 0),
        label: (data.label as ScoreLabel) ?? "try_again",
        mistakes: [],
        processingMs: 0,
        mock: Boolean(data.mock),
      },
      createdAt: parseTimestamp(data.createdAt) ?? new Date().toISOString(),
    };
  });
  await AsyncStorage.setItem(
    `${ATTEMPTS_CACHE_PREFIX}${uid}`,
    JSON.stringify(items),
  );
  return items;
}

export async function saveTwisterResult(params: {
  uid: string;
  twisterId: string;
  score: number;
  label: ScoreLabel;
  words: Array<{ word: string; status: string; wrongSounds: string[] }>;
}): Promise<void> {
  const attemptRef = doc(db, "attempts", `${params.uid}_${params.twisterId}_${Date.now()}`);
  const userRef = doc(db, "users", params.uid);
  const batch = writeBatch(db);
  const points = params.label === "correct" ? 10 : params.label === "close" ? 6 : 3;
  batch.set(attemptRef, {
    uid: params.uid,
    kind: "twister",
    twisterId: params.twisterId,
    score: params.score,
    label: params.label,
    words: params.words,
    createdAt: serverTimestamp(),
  });
  batch.set(
    userRef,
    {
      twisterPoints: increment(points),
      twisterCount: increment(1),
    },
    { merge: true },
  );
  await batch.commit();
}

export async function fetchTwisterBests(
  uid: string,
): Promise<Record<string, number>> {
  const q = query(
    collection(db, "attempts"),
    where("uid", "==", uid),
    where("kind", "==", "twister"),
  );
  const snap = await getDocs(q);
  const bests: Record<string, number> = {};
  for (const attempt of snap.docs) {
    const data = attempt.data();
    const twisterId = typeof data.twisterId === "string" ? data.twisterId : "";
    const score = typeof data.score === "number" ? data.score : 0;
    if (twisterId) bests[twisterId] = Math.max(bests[twisterId] ?? 0, score);
  }
  return bests;
}
