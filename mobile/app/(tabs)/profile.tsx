import { router } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { useAuth } from "@/hooks/useAuth";
import type { UserRole } from "@/types";

const ROLE_LABELS: Record<UserRole, string> = {
  learner: "Learner",
  parent: "Parent",
  therapist: "Therapist",
};

export default function ProfileScreen() {
  const { user, profile, error, refreshProfile, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const displayName =
    profile?.name || user?.displayName || "Phonix Learner";
  const displayEmail = profile?.email || user?.email || "";
  const roleLabel = profile ? ROLE_LABELS[profile.role] : "Learner";
  const level = profile?.level ?? 1;

  function confirmLogout() {
    Alert.alert("Log out", "Are you sure you want to log out of Phonix?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: () => {
          void handleLogout();
        },
      },
    ]);
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
    } catch (err) {
      Alert.alert(
        "Log out failed",
        err instanceof Error
          ? err.message
          : "Could not log out right now. Please try again.",
      );
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <Screen>
      <View className="gap-2">
        <AppText variant="title" className="text-ink">
          Profile
        </AppText>
        <AppText className=" text-base leading-6 text-ink">
          Your account details and family settings.
        </AppText>
      </View>

      <Card variant="outline" className="gap-4">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 gap-1">
            <AppText variant="sub" className="text-ink">
              {displayName}
            </AppText>
            {displayEmail ? (
              <AppText variant="caption" className="text-ink">
                {displayEmail}
              </AppText>
            ) : null}
          </View>
          <Badge label={roleLabel} />
        </View>

        {profile?.role === "learner" ? (
          <View className="flex-row items-center justify-between border-t border-soft/40 pt-3">
            <AppText variant="caption" className="text-ink">
              Current level
            </AppText>
            <AppText variant="sub" className="text-primary">
              Level {level}
            </AppText>
          </View>
        ) : null}
      </Card>

      {error && !profile ? (
        <Card variant="outline" className="gap-3 border-soft/40">
          <AppText className="text-base text-ink">{error}</AppText>
          <Button
            label="Retry loading profile"
            variant="secondary"
            size="small"
            onPress={() => void refreshProfile()}
          />
        </Card>
      ) : null}

      <View className="gap-3">
        <Button
          label="Settings"
          onPress={() => router.push("/settings")}
          variant="secondary"
        />
        {profile?.role === "learner" ? (
          <Button
            label="Share with parent or therapist"
            onPress={() => router.push("/share-code")}
          />
        ) : null}
        {profile?.role === "parent" || profile?.role === "therapist" ? (
          <Button
            label="Open Learners"
            onPress={() => router.push("/(tabs)/learners")}
          />
        ) : null}
        <Button
          label="Log out"
          variant="ghost"
          onPress={confirmLogout}
          loading={loggingOut}
        />
      </View>
    </Screen>
  );
}
