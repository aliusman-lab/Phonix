import { describe, expect, test } from "@jest/globals";
import {
  dailyGoalProgress,
  levelFromPoints,
  levelProgress,
  pointsFor,
  updateStreak,
} from "@/utils/game";

describe("game progression", () => {
  test.each([
    ["correct", 10],
    ["close", 5],
    ["try_again", 1],
  ] as const)("awards points for %s", (label, points) => {
    expect(pointsFor(label)).toBe(points);
  });

  test("uses the documented quadratic level curve", () => {
    expect(levelFromPoints(0)).toBe(1);
    expect(levelFromPoints(49)).toBe(1);
    expect(levelFromPoints(50)).toBe(2);
    expect(levelFromPoints(200)).toBe(3);
    expect(levelProgress(75)).toMatchObject({
      level: 2,
      currentLevelMinPoints: 50,
      nextLevelPoints: 200,
      pointsIntoLevel: 25,
    });
  });

  test("keeps streaks across month and year boundaries", () => {
    expect(updateStreak("2024-12-31", "2025-01-01", 4, 4)).toMatchObject({
      streak: 5,
      bestStreak: 5,
      lastPracticeDate: "2025-01-01",
    });
    expect(updateStreak("2024-02-28", "2024-02-29", 2, 2).streak).toBe(3);
  });

  test("does not break on DST calendar dates, and resets after a gap", () => {
    expect(updateStreak("2025-03-08", "2025-03-09", 6, 6).streak).toBe(7);
    expect(updateStreak("2025-03-09", "2025-03-11", 7, 7)).toMatchObject({
      streak: 1,
      bestStreak: 7,
    });
  });

  test("same local date does not increment a streak twice", () => {
    expect(updateStreak("2026-06-05", "2026-06-05", 3, 5)).toMatchObject({
      streak: 3,
      bestStreak: 5,
    });
  });

  test("clamps daily-goal progress at the selected goal", () => {
    expect(
      dailyGoalProgress({ attempts: 13, correct: 7, scoreSum: 800 }, 10),
    ).toMatchObject({
      completed: 13,
      remaining: 0,
      progressFraction: 1,
      isReached: true,
    });
  });
});
