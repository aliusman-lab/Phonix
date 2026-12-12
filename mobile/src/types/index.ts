export type UserRole = "learner" | "parent" | "therapist";

export type UserProfile = {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  level: number;
  points: number;
  streak: number;
  lastPracticeDate: string | null;
  createdAt: string | null;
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

export type ScoreLabel = "correct" | "close" | "try_again";

export type MistakeType = "substitution" | "deletion" | "insertion";

export type Mistake = {
  expected: string;
  spoken: string;
  type: MistakeType;
  tip: string;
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
  warnings: string[];
  details: {
    audioDurationMs: number;
    transcriptConfidence: number;
    timingsMs: Record<string, number>;
    expectedIpa: string[];
    spokenIpa: string[];
  };
};

export type HealthStatus = {
  status: string;
  version: string;
  modelsLoaded: boolean;
  wordsLoaded: number;
  scoringMode: "real" | "mock";
};

export type SoundTip = {
  title: string;
  instruction: string;
};

export type TipsCatalog = {
  sounds: Record<SoundId, SoundTip>;
  confusions: Record<string, string>;
};

export type Attempt = {
  id: string;
  wordId: string;
  userId: string;
  result: ScoreResult;
  createdAt: string;
};
