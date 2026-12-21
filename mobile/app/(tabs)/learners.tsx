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
import { getProgress } from "@/services/progress";
import type { UserProgress } from "@/types";
import { needsAttention } from "@/utils/roles";

export default function LearnersScreen() {
  const { user, profile } = useAuth();
  const [links, setLinks] = useState<LearnerLink[]>([]);
  const [search, setSearch] = useState("");
  const [sortMode, setSortMode] = useState<"name" | "needsAttention">("name");
  const [progressByLearner, setProgressByLearner] = useState<
    Record<string, UserProgress>
  >({});
  const isTherapist = profile?.role === "therapist";

  useEffect(() => {
    if (!user?.uid) return;
    const unsub = subscribeSupervisorLinks(user.uid, setLinks);
    return unsub;
  }, [user?.uid]);

  const approved = links.filter((l) => l.status === "approved");
  const pending = links.filter((l) => l.status === "pending");

  useEffect(() => {
    if (!isTherapist) return;
    let active = true;
    void Promise.all(
      approved.map(
        async (link) =>
          [link.learnerUid, await getProgress(link.learnerUid)] as const,
      ),
    ).then((entries) => {
      if (active) setProgressByLearner(Object.fromEntries(entries));
    });
    return () => {
      active = false;
    };
  }, [approved.map((link) => link.id).join("|"), isTherapist]);

  function learnerNeedsAttention(learnerUid: string): boolean {
    const progress = progressByLearner[learnerUid];
    if (!progress) return false;
    const today = new Date();
    const cutoff = new Date(today);
    cutoff.setDate(today.getDate() - 7);
    let attempts = 0;
    let correct = 0;
    for (const [date, daily] of Object.entries(progress.daily)) {
      if (new Date(`${date}T00:00:00`) >= cutoff) {
        attempts += daily.attempts;
        correct += daily.correct;
      }
    }
    const accuracy = attempts > 0 ? Math.round((correct / attempts) * 100) : 0;
    return needsAttention(
      accuracy,
      attempts,
      progress.updatedAt ? progress.updatedAt.slice(0, 10) : null,
    );
  }

  const filteredApproved = approved
    .filter((l) => {
      if (!isTherapist || !search.trim()) return true;
      return (l.learnerName ?? "Learner")
        .toLowerCase()
        .includes(search.trim().toLowerCase());
    })
    .sort((a, b) =>
      sortMode === "name"
        ? (a.learnerName ?? "").localeCompare(b.learnerName ?? "")
        : Number(learnerNeedsAttention(b.learnerUid)) -
          Number(learnerNeedsAttention(a.learnerUid)),
    );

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
        <View className="gap-2">
          <Input
            label="Search learners"
            placeholder="Search by name..."
            value={search}
            onChangeText={setSearch}
          />
          <View className="flex-row gap-2">
            <Button
              label="Name"
              variant={sortMode === "name" ? "primary" : "secondary"}
              size="small"
              onPress={() => setSortMode("name")}
            />
            <Button
              label="Needs attention"
              variant={sortMode === "needsAttention" ? "primary" : "secondary"}
              size="small"
              onPress={() => setSortMode("needsAttention")}
            />
          </View>
        </View>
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
