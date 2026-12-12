import { useEffect, useState } from "react";
import { Switch, Text, View } from "react-native";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";
import { colors } from "@/constants/colors";
import { API_URL, DISCLAIMER } from "@/constants/config";
import { getHealth } from "@/services/api";
import {
  getSaveRecordingsPreference,
  setSaveRecordingsPreference,
} from "@/services/storage";
import type { HealthStatus } from "@/types";

const HEALTH_CHECK_TIMEOUT_MS = 45000;
const WAKING_UP_THRESHOLD_MS = 3000;

export default function SettingsScreen() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [wakingUp, setWakingUp] = useState(false);
  const [checkCount, setCheckCount] = useState(0);
  const [saveRecordings, setSaveRecordings] = useState(false);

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

  return (
    <PlaceholderScreen
      title="Settings"
      description="Practice privacy, server status, and app details."
      showBack
    >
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
              {health.scoringMode === "mock"
                ? "Emergency mock mode"
                : health.modelsLoaded
                  ? "AI models ready"
                  : "Server is loading models, please wait"}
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

      {/* TODO(phase-9): Add notification preferences and account actions in Settings. */}
      <Card variant="outline">
        <Text className="font-poppins text-xs leading-5 text-muted">
          {DISCLAIMER}
        </Text>
      </Card>
    </PlaceholderScreen>
  );
}
