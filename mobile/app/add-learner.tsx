import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";
import { useAuth } from "@/hooks/useAuth";
import { requestLinkWithCode } from "@/services/linking";

export default function AddLearnerModal() {
  const { user, profile } = useAuth();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (!user?.uid || !profile) return;
    setError(null);
    setLoading(true);
    try {
      await requestLinkWithCode({
        code,
        parentUid: user.uid,
        parentName: profile.name || user.displayName || "Family member",
        parentRole: profile.role,
      });
      router.back();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not send link request. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <PlaceholderScreen
      title="Add learner"
      description="Enter the 6-character invite code from the learner's Share screen."
      showBack
    >
      <Input
        label="Invite code"
        placeholder="e.g. AB7K9P"
        value={code}
        onChangeText={(text) => {
          setCode(text.toUpperCase());
          if (error) setError(null);
        }}
        autoCapitalize="characters"
        maxLength={6}
      />

      {error ? (
        <Card variant="outline" className="border-error bg-red-50 p-4">
          <Text className="font-poppins text-sm text-error">{error}</Text>
        </Card>
      ) : null}

      <View className="gap-3">
        <Button
          label="Send request"
          loading={loading}
          onPress={() => void handleSubmit()}
        />
        <Button
          label="Cancel"
          variant="ghost"
          disabled={loading}
          onPress={() => router.back()}
        />
      </View>
    </PlaceholderScreen>
  );
}
