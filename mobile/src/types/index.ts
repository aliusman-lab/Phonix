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

export type WordLevel = "beginner" | "intermediate" | "advanced";

export type Word = {
  id: string;
  text: string;
  soundId: SoundId;
  level: WordLevel;
  phonetic?: string;
};

export type ScoreLabel = "correct" | "close" | "try_again";

export type Mistake = {
  soundId: SoundId;
  expected: string;
  heard: string;
  feedback?: string;
};

export type ScoreResult = {
  label: ScoreLabel;
  score: number;
  feedback: string;
  mistakes: Mistake[];
};

export type Attempt = {
  id: string;
  wordId: string;
  userId: string;
  result: ScoreResult;
  createdAt: string;
};
