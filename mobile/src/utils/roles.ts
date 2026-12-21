import type { SoundId, UserProgress } from "@/types";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // unambiguous chars (no 0/O, 1/I)
export const INVITE_CODE_LENGTH = 6;
export const INVITE_CODE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function generateInviteCode(
  randomFn: () => number = Math.random,
): string {
  let code = "";
  for (let i = 0; i < INVITE_CODE_LENGTH; i += 1) {
    const idx = Math.floor(randomFn() * CODE_ALPHABET.length);
    code += CODE_ALPHABET[idx] ?? "A";
  }
  return code;
}

export function normalizeInviteCode(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/[01]/g, (character) => (character === "0" ? "D" : "L"))
    .replace(/[OI]/g, (character) => (character === "O" ? "D" : "L"));
}

export function isInviteCodeExpired(
  expiresAtIso: string | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!expiresAtIso) return true;
  const parsed = Date.parse(expiresAtIso);
  if (Number.isNaN(parsed)) return true;
  return parsed <= nowMs;
}

export type WeeklyReport = {
  thisWeekWords: number;
  lastWeekWords: number;
  thisWeekAccuracy: number;
  lastWeekAccuracy: number;
  accuracyDelta: number;
};

export function computeWeeklyReport(
  daily: UserProgress["daily"],
  today: Date = new Date(),
): WeeklyReport {
  const formatDate = (d: Date): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  let thisWeekWords = 0;
  let thisWeekCorrect = 0;
  let lastWeekWords = 0;
  let lastWeekCorrect = 0;

  for (let i = 0; i < 14; i += 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const entry = daily[formatDate(d)];
    if (!entry) continue;
    if (i < 7) {
      thisWeekWords += entry.attempts;
      thisWeekCorrect += entry.correct;
    } else {
      lastWeekWords += entry.attempts;
      lastWeekCorrect += entry.correct;
    }
  }

  const thisWeekAccuracy =
    thisWeekWords > 0 ? Math.round((thisWeekCorrect / thisWeekWords) * 100) : 0;
  const lastWeekAccuracy =
    lastWeekWords > 0 ? Math.round((lastWeekCorrect / lastWeekWords) * 100) : 0;

  return {
    thisWeekWords,
    lastWeekWords,
    thisWeekAccuracy,
    lastWeekAccuracy,
    accuracyDelta: thisWeekAccuracy - lastWeekAccuracy,
  };
}

export function needsAttention(
  weeklyAccuracy: number,
  weeklyWords: number,
  lastPracticeDate: string | null,
  today: Date = new Date(),
): boolean {
  if (weeklyWords > 0 && weeklyAccuracy < 50) return true;
  if (!lastPracticeDate) return true;

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(lastPracticeDate.trim());
  if (!match) return true;
  const lastMs = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  const todayMs = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const daysSince = Math.round((todayMs - lastMs) / 86_400_000);
  return daysSince >= 3;
}

export function buildWeeklyShareText(
  learnerName: string,
  report: WeeklyReport,
  weakestSound: SoundId | null,
): string {
  const focusLine = weakestSound
    ? `Suggested focus sound: ${weakestSound.toUpperCase()}`
    : "Suggested focus sound: keep practising a mix of sounds";
  return [
    `Phonix Weekly Report — ${learnerName}`,
    `This week: ${report.thisWeekWords} words, ${report.thisWeekAccuracy}% accuracy`,
    `Last week: ${report.lastWeekWords} words, ${report.lastWeekAccuracy}% accuracy`,
    focusLine,
  ].join("\n");
}
