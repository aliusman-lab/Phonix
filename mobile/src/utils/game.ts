import type { DailyProgress, ScoreLabel } from "@/types";

export const DEFAULT_DAILY_GOAL = 10;

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseLocalDateToUtcMidnightMs(dateStr: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  // Use UTC midnight of the calendar date so DST transitions never skew day counts.
  return Date.UTC(year, month, day);
}

export function pointsFor(label: ScoreLabel): number {
  if (label === "correct") return 10;
  if (label === "close") return 5;
  return 1;
}

/**
 * Gentle progression curve:
 * level = floor(sqrt(points / 50)) + 1
 * Level 1: 0-49 pts, Level 2: 50-199 pts, Level 3: 200-449 pts, Level 4: 450-799 pts.
 */
export function levelFromPoints(points: number): number {
  const safePoints = Math.max(0, points);
  return Math.floor(Math.sqrt(safePoints / 50)) + 1;
}

export function levelProgress(points: number): {
  level: number;
  currentLevelFloor: number;
  currentLevelMinPoints: number;
  nextLevelPoints: number;
  pointsIntoLevel: number;
  progress: number;
} {
  const safePoints = Math.max(0, points);
  const level = levelFromPoints(safePoints);
  const currentLevelFloor = 50 * Math.pow(level - 1, 2);
  const nextLevelPoints = 50 * Math.pow(level, 2);
  const span = Math.max(1, nextLevelPoints - currentLevelFloor);
  const progress = Math.min(
    1,
    Math.max(0, (safePoints - currentLevelFloor) / span),
  );

  return {
    level,
    currentLevelFloor,
    currentLevelMinPoints: currentLevelFloor,
    nextLevelPoints,
    pointsIntoLevel: safePoints - currentLevelFloor,
    progress,
  };
}

export function updateStreak(
  lastPracticeDate: string | null,
  today: string | null,
  currentStreak: number,
  bestStreak: number,
  getNow: () => Date = () => new Date(),
): { streak: number; bestStreak: number; lastPracticeDate: string } {
  const resolvedToday = today ?? getLocalDateString(getNow());
  const safeCurrent = Math.max(0, currentStreak);
  const safeBest = Math.max(0, bestStreak);

  if (!lastPracticeDate) {
    const next = Math.max(1, safeCurrent);
    return {
      streak: next,
      bestStreak: Math.max(safeBest, next),
      lastPracticeDate: resolvedToday,
    };
  }

  const prevMs = parseLocalDateToUtcMidnightMs(lastPracticeDate);
  const todayMs = parseLocalDateToUtcMidnightMs(resolvedToday);
  if (prevMs === null || todayMs === null) {
    return {
      streak: 1,
      bestStreak: Math.max(safeBest, 1),
      lastPracticeDate: resolvedToday,
    };
  }

  const diffDays = Math.round((todayMs - prevMs) / 86_400_000);

  if (diffDays <= 0) {
    const kept = Math.max(1, safeCurrent);
    return {
      streak: kept,
      bestStreak: Math.max(safeBest, kept),
      lastPracticeDate: resolvedToday,
    };
  }

  if (diffDays === 1) {
    const next = safeCurrent + 1;
    return {
      streak: next,
      bestStreak: Math.max(safeBest, next),
      lastPracticeDate: resolvedToday,
    };
  }

  return {
    streak: 1,
    bestStreak: Math.max(safeBest, 1),
    lastPracticeDate: resolvedToday,
  };
}

export function dailyGoalProgress(
  dailyStats: DailyProgress | undefined,
  goal: number = DEFAULT_DAILY_GOAL,
): {
  attempts: number;
  goal: number;
  remaining: number;
  ratio: number;
  reached: boolean;
  completed: number;
  progressFraction: number;
  isReached: boolean;
} {
  const safeGoal = Math.max(1, goal);
  const attempts = Math.max(0, dailyStats?.attempts ?? 0);
  const remaining = Math.max(0, safeGoal - attempts);
  const ratio = Math.min(1, attempts / safeGoal);

  return {
    attempts,
    goal: safeGoal,
    remaining,
    ratio,
    reached: attempts >= safeGoal,
    completed: attempts,
    progressFraction: ratio,
    isReached: attempts >= safeGoal,
  };
}
