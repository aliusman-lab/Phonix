import { router } from "expo-router";
import { Plus, Users } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/colors";
import { useAuth } from "@/hooks/useAuth";
import {
  removeLink,
  subscribeSupervisorLinks,
  type LearnerLink,
} from "@/services/linking";

export default function LearnersScreen() {
  const { user, profile } = useAuth();
  const [links, setLinks] = useState<LearnerLink[]>([]);
  const [search, setSearch] = useState("");
  const isTherapist = profile?.role === "therapist";

  useEffect(() => {
    if (!user?.uid) return;
    const unsub = subscribeSupervisorLinks(user.uid, setLinks);
    return unsub;
  }, [user?.uid]);

  const approved = links.filter((l) => l.status === "approved");
  const pending = links.filter((l) => l.status === "pending");

  const filteredApproved = approved.filter((l) => {
    if (!isTherapist || !search.trim()) return true;
    return (l.learnerName ?? "Learner")
      .toLowerCase()
      .includes(search.trim().toLowerCase());
  });

  return (
    <Screen>
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1">
          <Text className="font-poppins-bold text-3xl text-ink">Learners</Text>
          <Text className="font-poppins text-sm text-muted">
            {isTherapist
              ? "Monitor linked learners and set focus sounds."
              : "Follow your child's pronunciation progress."}
          </Text>
        </View>
      </View>

      <Button
        label="Add learner"
        icon={<Plus color={colors.onPrimary} size={18} />}
        onPress={() => router.push("/add-learner")}
      />

      {isTherapist && approved.length > 0 ? (
        <Input
          label="Search learners"
          placeholder="Search by name..."
          value={search}
          onChangeText={setSearch}
        />
      ) : null}

      {pending.length > 0 ? (
        <View className="gap-2">
          <Text className="font-poppins-semibold text-base text-ink">
            Pending approval ({pending.length})
          </Text>
          {pending.map((item) => (
            <Card
              key={item.id}
              variant="outline"
              className="flex-row items-center justify-between gap-3"
            >
              <View className="flex-1">
                <Text className="font-poppins-semibold text-base text-ink">
                  {item.learnerName ?? "Learner"}
                </Text>
                <Text className="font-poppins text-xs text-muted">
                  Waiting for learner approval
                </Text>
              </View>
              <Button
                label="Cancel"
                variant="ghost"
                size="small"
                onPress={() => void removeLink(item.id)}
              />
            </Card>
          ))}
        </View>
      ) : null}

      <View className="gap-2">
        <Text className="font-poppins-semibold text-base text-ink">
          Linked learners ({filteredApproved.length})
        </Text>
        {filteredApproved.length === 0 ? (
          <Card variant="outline" className="items-center gap-2 py-8">
            <Users color={colors.ink} size={28} />
            <Text className="text-center font-poppins text-sm text-muted">
              No linked learners yet. Tap &ldquo;Add learner&rdquo; and enter
              their 6-character invite code.
            </Text>
          </Card>
        ) : (
          filteredApproved.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: "/dashboard",
                  params: {
                    learnerUid: item.learnerUid,
                    learnerName: item.learnerName ?? "Learner",
                  },
                })
              }
            >
              <Card
                variant="outline"
                className="flex-row items-center justify-between gap-3 active:bg-grey"
              >
                <View className="flex-1 gap-0.5">
                  <Text className="font-poppins-semibold text-base text-ink">
                    {item.learnerName ?? "Learner"}
                  </Text>
                  <Text className="font-poppins text-xs text-muted">
                    Tap to view progress &amp; weekly report
                  </Text>
                </View>
                <Badge label="Approved" variant="correct" />
              </Card>
            </Pressable>
          ))
        )}
      </View>
    </Screen>
  );
}
