export type UserRole = "learner" | "parent" | "therapist";

export type UserProfile = {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  level: number;
  points: number;
  streak: number;
  bestStreak: number;
  dailyGoal: number;
  badges: Record<string, string>;
  lastPracticeDate: string | null;
  createdAt: string | null;
  activeInviteCode?: string | null;
  inviteCodeExpiresAt?: string | null;
  twisterPoints?: number;
  twisterCount?: number;
};

export type SignUpPayload = {
  name: string;
  email: string;
  password: string;
  role: UserRole;
};

export type SoundId =
  | "th"
  | "r"
  | "s"
  | "sh"
  | "ch"
  | "v"
  | "w"
  | "k"
  | "g";

export type WordLevel = "easy" | "medium" | "hard";

export type Word = {
  id: string;
  word: string;
  sound: SoundId;
  level: WordLevel;
  phonemes: string[];
  commonMistake: string;
  targetPhonemes: string[];
};

export type WordListResult = {
  words: Word[];
  total: number;
};

export type TwisterWordResult = {
  word: string;
  status: "clear" | "unclear" | "missing";
  wrongSounds: string[];
};

export type TwisterScoreResult = {
  twisterId: string;
  transcript: string;
  score: number;
  label: ScoreLabel;
  words: TwisterWordResult[];
  processingMs: number;
  mock: boolean;
  warnings: string[];
};

export type ScoreLabel = "correct" | "close" | "try_again";

export type MistakeType = "substitution" | "deletion" | "insertion";

export type Mistake = {
  expected: string;
  spoken: string;
  type: MistakeType;
  tip: string;
};

export type ScoreDetails = {
  audioDurationMs: number;
  transcriptConfidence: number;
  timingsMs: Record<string, number>;
  expectedIpa: string[];
  spokenIpa: string[];
};

export type ScoreResult = {
  word: string;
  transcript: string;
  targetPhonemes: string[];
  spokenPhonemes: string[];
  score: number;
  label: ScoreLabel;
  mistakes: Mistake[];
  processingMs: number;
  mock: boolean;
  warnings?: string[];
  details?: ScoreDetails;
};

export type HealthStatus = {
  status: string;
  version: string;
  modelsLoaded: boolean;
  wordsLoaded: number;
  scoringMode?: string;
};

export type RecentAttemptRecord = {
  id: string;
  wordId: string;
  word: string;
  targetSound: SoundId;
  score: number;
  label: ScoreLabel;
  mistakenPhonemes: string[];
  mock: boolean;
  createdAt: string;
};

export type SoundTip = {
  title: string;
  instruction: string;
};

export type TipsCatalog = {
  sounds: Record<SoundId, SoundTip>;
  confusions: Record<string, string>;
};

export type ProgressTotals = {
  attempts: number;
  correct: number;
  close: number;
  tryAgain: number;
  scoreSum: number;
  points: number;
};

export type SoundProgress = {
  attempts: number;
  correct: number;
  close: number;
  tryAgain: number;
  scoreSum: number;
  lastPracticedAt: string | null;
};

export type WordProgress = {
  attempts: number;
  bestScore: number;
  lastScore: number;
  lastLabel: ScoreLabel;
  lastAt: string;
};

export type DailyProgress = {
  attempts: number;
  correct: number;
  scoreSum: number;
};

export type UserProgress = {
  totals: ProgressTotals;
  sounds: Partial<Record<SoundId, SoundProgress>>;
  words: Record<string, WordProgress>;
  daily: Record<string, DailyProgress>;
  updatedAt: string | null;
};

export type BadgeDefinition = {
  id: string;
  title: string;
  description: string;
  icon: string;
  soundId?: SoundId;
};

export type SessionMode = "adaptive" | "lesson" | "review";

export type SessionWordResult = {
  wordId: string;
  word: string;
  targetSound: SoundId;
  score: number;
  label: ScoreLabel;
  pointsEarned: number;
};

export type SessionSummary = {
  totalWords: number;
  averageScore: number;
  correctCount: number;
  closeCount: number;
  tryAgainCount: number;
  pointsEarned: number;
  weakestSound: SoundId | null;
  failedWordIds: string[];
  newBadgeIds: string[];
};

export type Attempt = {
  id: string;
  wordId: string;
  word?: string;
  targetSound?: SoundId;
  userId: string;
  result: ScoreResult;
  createdAt: string;
};
