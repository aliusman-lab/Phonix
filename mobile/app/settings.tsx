import { useEffect, useState } from "react";
import { Alert, Pressable, Switch, Text, View } from "react-native";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";
import { colors } from "@/constants/colors";
import { API_URL, DISCLAIMER } from "@/constants/config";
import { useAuth } from "@/hooks/useAuth";
import { getHealth } from "@/services/api";
import { resetUserProgress, updateDailyGoal } from "@/services/progress";
import {
  getSaveRecordingsPreference,
  setSaveRecordingsPreference,
} from "@/services/storage";
import { useProgressStore } from "@/store/useProgressStore";
import type { HealthStatus } from "@/types";

const HEALTH_CHECK_TIMEOUT_MS = 45000;
const WAKING_UP_THRESHOLD_MS = 3000;
const DAILY_GOAL_OPTIONS = [5, 10, 15, 20] as const;

export default function SettingsScreen() {
  const { user, profile, refreshProfile } = useAuth();
  const clearProgressStore = useProgressStore((state) => state.clear);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [wakingUp, setWakingUp] = useState(false);
  const [checkCount, setCheckCount] = useState(0);
  const [saveRecordings, setSaveRecordings] = useState(false);
  const [dailyGoal, setDailyGoal] = useState<number>(profile?.dailyGoal ?? 10);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getSaveRecordingsPreference()
      .then((enabled) => {
        if (!cancelled) {
          setSaveRecordings(enabled);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const wakeTimer = setTimeout(() => {
      if (!cancelled) {
        setWakingUp(true);
      }
    }, WAKING_UP_THRESHOLD_MS);

    getHealth({ timeoutMs: HEALTH_CHECK_TIMEOUT_MS })
      .then((result) => {
        if (cancelled) return;
        setHealth(result);
        setErrorMessage(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setHealth(null);
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Cannot reach the server. Check your internet and server address.",
        );
      })
      .finally(() => {
        clearTimeout(wakeTimer);
        if (!cancelled) {
          setWakingUp(false);
          setChecking(false);
        }
      });

    return () => {
      cancelled = true;
      clearTimeout(wakeTimer);
    };
  }, [checkCount]);

  function handleCheckAgain() {
    setChecking(true);
    setWakingUp(false);
    setCheckCount((count) => count + 1);
  }

  function handleToggleSaveRecordings(nextValue: boolean) {
    setSaveRecordings(nextValue);
    void setSaveRecordingsPreference(nextValue);
  }

  async function handleSelectGoal(goal: number) {
    setDailyGoal(goal);
    if (user?.uid) {
      await updateDailyGoal(user.uid, goal).catch(() => undefined);
      await refreshProfile().catch(() => undefined);
    }
  }

  function handleResetProgress() {
    if (!user?.uid) return;
    Alert.alert(
      "Reset my progress?",
      "This will clear your points, streak, badges, and sound progress counters. Your past attempt history stays in Firestore.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Continue",
          style: "destructive",
          onPress: () => {
            Alert.alert(
              "Are you completely sure?",
              "Your level, streak, and badges will be reset to zero.",
              [
                { text: "Keep progress", style: "cancel" },
                {
                  text: "Reset now",
                  style: "destructive",
                  onPress: () => {
                    void performReset();
                  },
                },
              ],
            );
          },
        },
      ],
    );
  }

  async function performReset() {
    if (!user?.uid) return;
    setResetting(true);
    try {
      await resetUserProgress(user.uid);
      clearProgressStore();
      await refreshProfile();
      Alert.alert("Progress reset", "Your points, streak, and counters are now reset.");
    } catch {
      Alert.alert(
        "Reset failed",
        "Could not reset progress right now. Check your connection and try again.",
      );
    } finally {
      setResetting(false);
    }
  }

  return (
    <PlaceholderScreen
      title="Settings"
      description="Daily goal, privacy, server status, and progress."
      showBack
    >
      <Card variant="outline" className="gap-3">
        <Text className="font-poppins-semibold text-base text-ink">
          Daily goal (words per day)
        </Text>
        <View className="flex-row gap-2">
          {DAILY_GOAL_OPTIONS.map((goal) => {
            const selected = dailyGoal === goal;
            return (
              <Pressable
                key={goal}
                onPress={() => void handleSelectGoal(goal)}
                className={`min-h-12 flex-1 items-center justify-center rounded-2xl border ${
                  selected
                    ? "border-phonix bg-phonix-mint"
                    : "border-grey bg-white"
                }`}
              >
                <Text
                  className={`font-poppins-semibold text-sm ${
                    selected ? "text-phonix-dark" : "text-ink"
                  }`}
                >
                  {goal}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card variant="outline" className="gap-3">
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1 gap-1">
            <Text className="font-poppins-semibold text-base text-ink">
              Save my recordings
            </Text>
            <Text className="font-poppins text-xs leading-5 text-muted">
              Keep audio clips on this device after practice. Recordings are
              never uploaded anywhere except for scoring.
            </Text>
          </View>
          <Switch
            value={saveRecordings}
            onValueChange={handleToggleSaveRecordings}
            trackColor={{ false: colors.grey, true: colors.phonix.mint }}
            thumbColor={saveRecordings ? colors.phonix.DEFAULT : colors.muted}
            accessibilityLabel="Save my recordings"
          />
        </View>
      </Card>

      <Card variant="outline" className="gap-4">
        <View className="flex-row items-center justify-between gap-3">
          <Text className="font-poppins-semibold text-base text-ink">
            Server status
          </Text>
          {checking ? (
            <Badge label="Checking..." />
          ) : health ? (
            <Badge label="Online" variant="correct" />
          ) : (
            <Badge label="Offline" variant="error" />
          )}
        </View>

        <View className="gap-1">
          <Text className="font-poppins-medium text-xs uppercase text-muted">
            API URL
          </Text>
          <Text className="font-poppins text-sm text-ink">{API_URL}</Text>
        </View>

        {checking && wakingUp ? (
          <Text className="font-poppins text-sm leading-5 text-phonix-dark">
            Server is waking up. Free hosting can take up to 30–45 seconds on
            the first request...
          </Text>
        ) : null}

        {!checking && health ? (
          <View className="gap-1 border-t border-grey pt-3">
            <Text className="font-poppins text-sm text-ink">
              Version {health.version} · {health.wordsLoaded} words loaded
            </Text>
            <Text className="font-poppins text-xs text-muted">
              Scoring engine:{" "}
              {health.modelsLoaded ? "AI models ready" : "Mock mode"}
            </Text>
          </View>
        ) : null}

        {!checking && errorMessage ? (
          <Text className="font-poppins text-sm leading-5 text-error">
            {errorMessage}
          </Text>
        ) : null}

        <Button
          label="Check again"
          variant="secondary"
          size="small"
          onPress={handleCheckAgain}
          loading={checking}
        />
      </Card>

      <Card variant="outline" className="gap-3">
        <Text className="font-poppins-semibold text-base text-error">
          Reset my progress
        </Text>
        <Text className="font-poppins text-xs leading-5 text-muted">
          Clears your points, streak, badges, and sound counters. Your past
          attempt history stays saved.
        </Text>
        <Button
          label="Reset my progress"
          variant="secondary"
          size="small"
          onPress={handleResetProgress}
          loading={resetting}
        />
      </Card>

      {/* TODO(phase-9): Add notification preferences in Settings. */}
      <Card variant="outline">
        <Text className="font-poppins text-xs leading-5 text-muted">
          {DISCLAIMER}
        </Text>
      </Card>
    </PlaceholderScreen>
  );
}
