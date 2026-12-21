import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PlaceholderScreen } from "@/components/ui/PlaceholderScreen";
import { useAuth } from "@/hooks/useAuth";
import {
  createOrRotateInviteCode,
  deleteInviteCode,
  removeLink,
  respondToLinkRequest,
  subscribeLearnerLinks,
  type LearnerLink,
} from "@/services/linking";
import { isInviteCodeExpired } from "@/utils/roles";

export default function ShareCodeScreen() {
  const { user, profile } = useAuth();
  const [code, setCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [links, setLinks] = useState<LearnerLink[]>([]);

  useEffect(() => {
    if (!user?.uid) return;
    const unsub = subscribeLearnerLinks(user.uid, setLinks);
    return unsub;
  }, [user?.uid]);

  useEffect(() => {
    if (!profile) return;
    if (
      profile.activeInviteCode &&
      !isInviteCodeExpired(profile.inviteCodeExpiresAt)
    ) {
      setCode(profile.activeInviteCode);
      setExpiresAt(profile.inviteCodeExpiresAt ?? null);
      return;
    }
    setCode(null);
    setExpiresAt(null);
  }, [profile]);

  async function handleGenerate() {
    if (!user?.uid) return;
    setGenerating(true);
    try {
      const res = await createOrRotateInviteCode(
        user.uid,
        profile?.name || user.displayName || "Learner",
        code,
      );
      setCode(res.code);
      setExpiresAt(res.expiresAt);
    } finally {
      setGenerating(false);
    }
  }

  async function handleDelete() {
    if (!user?.uid) return;
    setGenerating(true);
    try {
      await deleteInviteCode(user.uid, code);
      setCode(null);
      setExpiresAt(null);
    } finally {
      setGenerating(false);
    }
  }

  const pending = links.filter((l) => l.status === "pending");
  const approved = links.filter((l) => l.status === "approved");

  return (
    <PlaceholderScreen
      title="Share progress"
      description="Create an invite code for a parent or therapist to view your progress."
      showBack
    >
      <Card variant="mint" className="items-center gap-2 py-5">
        <Text className="font-poppins-medium text-xs uppercase text-phonix-dark">
          Your invite code
        </Text>
        <Text className="font-poppins-bold text-4xl text-phonix-dark">
          {code ?? "------"}
        </Text>
        {expiresAt ? (
          <Text className="font-poppins text-xs text-ink">
            Expires in 7 days
          </Text>
        ) : null}
        <View className="mt-2 w-full">
          <Button
            label={code ? "Generate new code" : "Create invite code"}
            loading={generating}
            onPress={() => void handleGenerate()}
          />
        </View>
        {code ? (
          <View className="w-full">
            <Button
              label="Delete code"
              variant="ghost"
              disabled={generating}
              onPress={() => void handleDelete()}
            />
          </View>
        ) : null}
      </Card>

      <View className="gap-2">
        <Text className="font-poppins-semibold text-base text-ink">
          Pending requests ({pending.length})
        </Text>
        {pending.length === 0 ? (
          <Card variant="outline">
            <Text className="font-poppins text-sm text-muted">
              No pending requests right now.
            </Text>
          </Card>
        ) : (
          pending.map((item) => (
            <Card key={item.id} variant="outline" className="gap-3">
              <View className="flex-row items-center justify-between">
                <Text className="font-poppins-semibold text-base text-ink">
                  {item.parentName ?? "Family member"}
                </Text>
                <Badge label={item.parentRole} />
              </View>
              <View className="flex-row gap-2">
                <View className="flex-1">
                  <Button
                    label="Approve"
                    size="small"
                    onPress={() =>
                      void respondToLinkRequest(item.id, "approved")
                    }
                  />
                </View>
                <View className="flex-1">
                  <Button
                    label="Decline"
                    variant="secondary"
                    size="small"
                    onPress={() =>
                      void respondToLinkRequest(item.id, "rejected")
                    }
                  />
                </View>
              </View>
            </Card>
          ))
        )}
      </View>

      <View className="gap-2">
        <Text className="font-poppins-semibold text-base text-ink">
          Linked people ({approved.length})
        </Text>
        {approved.length === 0 ? (
          <Card variant="outline">
            <Text className="font-poppins text-sm text-muted">
              Nobody is linked yet.
            </Text>
          </Card>
        ) : (
          approved.map((item) => (
            <Card
              key={item.id}
              variant="outline"
              className="flex-row items-center justify-between gap-3"
            >
              <View className="flex-1">
                <Text className="font-poppins-semibold text-base text-ink">
                  {item.parentName ?? "Family member"}
                </Text>
                <Text className="font-poppins text-xs capitalize text-muted">
                  {item.parentRole}
                </Text>
              </View>
              <Button
                label="Remove"
                variant="ghost"
                size="small"
                onPress={() => void removeLink(item.id)}
              />
            </Card>
          ))
        )}
      </View>
    </PlaceholderScreen>
  );
}
