import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Share, TextInput, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";
import { colors } from "@/constants/colors";
import { useAuth } from "@/hooks/useAuth";
import {
  getCoachNote,
  saveCoachNote,
  setFocusSound,
  subscribeFocusSound,
} from "@/services/linking";
import { fetchLearnerAttempts, getProgress } from "@/services/progress";
import type { Attempt, SoundId, UserProgress } from "@/types";
import { ALL_SOUNDS } from "@/utils/adaptive";
import { buildWeeklyShareText, computeWeeklyReport } from "@/utils/roles";

export default function DashboardScreen() {
  const { learnerUid, learnerName } = useLocalSearchParams<{
    learnerUid?: string;
    learnerName?: string;
  }>();
  const { user, profile } = useAuth();
  const isTherapist = profile?.role === "therapist";

  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [focusSound, setFocusSoundState] = useState<SoundId | null>(null);
  const [note, setNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);

  const displayName = learnerName || "Learner";

  useEffect(() => {
    if (!learnerUid) return;
    let cancelled = false;
    getProgress(learnerUid)
      .then((data) => {
        if (!cancelled) {
          setProgress(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : "Could not load progress.";
          setError(__DEV__ ? msg : "Could not load learner progress right now.");
        }
      });
    fetchLearnerAttempts(learnerUid, 10)
      .then((items) => {
        if (!cancelled) setAttempts(items.filter((item) => item.word));
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : "Could not load attempts.";
          setError(__DEV__ ? msg : "Could not load learner attempts right now.");
        }
      });

    const unsubFocus = subscribeFocusSound(learnerUid, (focus) => {
      setFocusSoundState(focus?.soundId ?? null);
    });

    if (isTherapist && user?.uid) {
      getCoachNote(learnerUid, user.uid)
        .then((text) => {
          if (!cancelled) setNote(text);
        })
        .catch(() => undefined);
    }

    return () => {
      cancelled = true;
      unsubFocus();
    };
  }, [isTherapist, learnerUid, user?.uid]);

  const report = progress ? computeWeeklyReport(progress.daily) : null;

  let weakestSound: SoundId | null = null;
  if (progress) {
    let lowest = Number.POSITIVE_INFINITY;
    for (const s of ALL_SOUNDS) {
      const st = progress.sounds[s];
      if (st && st.attempts > 0) {
        const acc = st.correct / st.attempts;
        if (acc < lowest) {
          lowest = acc;
          weakestSound = s;
        }
      }
    }
  }

  async function handleShare() {
    if (!report) return;
    await Share.share({
      message: buildWeeklyShareText(displayName, report, weakestSound),
    });
  }

  async function handleSelectFocus(sound: SoundId) {
    if (!learnerUid || !user?.uid) return;
    setFocusSoundState(sound);
    await setFocusSound(learnerUid, user.uid, sound).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Could not save focus sound.");
    });
  }

  async function handleSaveNote() {
    if (!learnerUid || !user?.uid) return;
    setSavingNote(true);
    setNoteSaved(false);
    try {
      await saveCoachNote(learnerUid, user.uid, note);
      setNoteSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save note.");
    } finally {
      setSavingNote(false);
    }
  }

  return (
    <PlaceholderScreen
      title={displayName}
      description="Read-only pronunciation overview and weekly report."
      showBack
    >
      {error ? (
        <Card variant="outline" className="border-error p-4">
          <AppText className="text-sm text-error">{error}</AppText>
        </Card>
      ) : null}

      {report ? (
        <Card variant="outline" className="gap-2">
          <AppText variant="sub" className="text-ink">
            This week vs last week
          </AppText>
          <AppText className="text-sm text-ink">
            This week: {report.thisWeekWords} words ({report.thisWeekAccuracy}% accuracy)
          </AppText>
          <AppText variant="caption" className="text-ink">
            Last week: {report.lastWeekWords} words ({report.lastWeekAccuracy}% accuracy)
          </AppText>
          <Button
            label="Share weekly summary"
            variant="secondary"
            size="small"
            onPress={() => void handleShare()}
          />
        </Card>
      ) : !error ? (
        <Card variant="outline">
          <AppText className="text-sm text-ink">
            No practice data yet for {displayName}.
          </AppText>
        </Card>
      ) : null}

      <Button
        label="Sound breakdown"
        onPress={() =>
          router.push({
            pathname: "/dashboard/sounds",
            params: { learnerUid, learnerName: displayName },
          })
        }
      />

      {attempts.length > 0 ? (
        <Card variant="outline" className="gap-2">
          <AppText variant="sub" className="text-ink">
            Recent attempts
          </AppText>
          {attempts.slice(0, 5).map((attempt) => (
            <View
              key={attempt.id}
              className="flex-row items-center justify-between border-b border-soft/20 py-2"
            >
              <AppText className="text-sm text-ink">
                {attempt.word ?? "Practice"}
              </AppText>
              <AppText variant="caption" className="text-ink">
                {attempt.result.score}% · {attempt.result.label.replace("_", " ")}
              </AppText>
            </View>
          ))}
        </Card>
      ) : null}

      {isTherapist && learnerUid ? (
        <>
          <Card variant="outline" className="gap-3">
            <AppText variant="sub" className="text-ink">
              Therapist focus sound
            </AppText>
            <View className="flex-row flex-wrap gap-2">
              {ALL_SOUNDS.map((sound) => {
                const selected = focusSound === sound;
                return (
                  <Pressable
                    key={sound}
                    onPress={() => void handleSelectFocus(sound)}
                    className={`rounded-2xl border px-3 py-2 ${
                      selected
                        ? "border-primary bg-primary"
                        : "border-soft/40 bg-bg"
                    }`}
                  >
                    <AppText
                      variant="caption"
                      className={selected ? "text-onPrimary" : "text-ink"}
                    >
                      {sound.toUpperCase()}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          <Card variant="outline" className="gap-3">
            <View className="flex-row items-center justify-between">
              <AppText variant="sub" className="text-ink">
                Private therapist note
              </AppText>
              {noteSaved ? <Badge label="Saved" variant="correct" /> : null}
            </View>
            <TextInput
              value={note}
              onChangeText={(text) => {
                setNote(text);
                if (noteSaved) setNoteSaved(false);
              }}
              placeholder="Write a private observation (only you can read this)..."
              placeholderTextColor={colors.ink}
              multiline
              className="min-h-24 rounded-2xl border border-soft/40 bg-bg p-3 text-base text-ink"
            />
            <Button
              label="Save note"
              variant="secondary"
              size="small"
              loading={savingNote}
              onPress={() => void handleSaveNote()}
            />
          </Card>
        </>
      ) : null}
    </PlaceholderScreen>
  );
}
