import badgesJson from "@/data/badges.json";
import type {
  BadgeDefinition,
  SessionSummary,
  UserProfile,
  UserProgress,
} from "@/types";
import { dailyGoalProgress, getLocalDateString } from "@/utils/game";

export const ALL_BADGES: readonly BadgeDefinition[] =
  badgesJson as BadgeDefinition[];

export function evaluateBadges(
  progress: UserProgress,
  user: Pick<UserProfile, "streak" | "bestStreak" | "dailyGoal" | "badges">,
  sessionSummary?: Pick<SessionSummary, "correctCount">,
  todayDate: string = getLocalDateString(),
): string[] {
  const alreadyEarned = user.badges ?? {};
  const newlyEarned: string[] = [];

  const checkAndAdd = (id: string, condition: boolean) => {
    if (condition && !alreadyEarned[id]) {
      newlyEarned.push(id);
    }
  };

  const { attempts, correct } = progress.totals;
  const bestStreak = Math.max(user.streak, user.bestStreak);

  checkAndAdd("first_word", attempts >= 1);
  checkAndAdd("ten_correct", correct >= 10);
  checkAndAdd("fifty_correct", correct >= 50);
  checkAndAdd("streak_3", bestStreak >= 3);
  checkAndAdd("streak_7", bestStreak >= 7);
  checkAndAdd("streak_30", bestStreak >= 30);

  const todayStats = progress.daily[todayDate];
  const goalInfo = dailyGoalProgress(todayStats, user.dailyGoal);
  checkAndAdd("goal_reached", goalInfo.reached);

  if (sessionSummary) {
    checkAndAdd("perfect_session", sessionSummary.correctCount >= 10);
  }

  for (const badge of ALL_BADGES) {
    if (!badge.soundId) continue;
    const stats = progress.sounds[badge.soundId];
    if (!stats || stats.attempts < 20) continue;
    const accuracy = stats.correct / stats.attempts;
    checkAndAdd(badge.id, accuracy >= 0.8);
  }

  return newlyEarned;
}
