import { Text, View } from "react-native";
import { BadgeCard } from "@/components/game/BadgeCard";
import { StreakBadge } from "@/components/game/StreakBadge";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { useAuth } from "@/hooks/useAuth";
import { ALL_BADGES } from "@/utils/badges";
import { levelProgress } from "@/utils/game";

export default function RewardsScreen() {
  const { profile } = useAuth();
  const points = profile?.points ?? 0;
  const streak = profile?.streak ?? 0;
  const bestStreak = profile?.bestStreak ?? 0;
  const earnedBadges = profile?.badges ?? {};
  const lvlInfo = levelProgress(points);

  const badgeRows: (typeof ALL_BADGES)[number][][] = [];
  for (let i = 0; i < ALL_BADGES.length; i += 2) {
    badgeRows.push(ALL_BADGES.slice(i, i + 2));
  }

  return (
    <Screen>
      <View className="gap-1">
        <Text className="font-poppins-bold text-3xl text-ink">Rewards</Text>
        <Text className="font-poppins text-base text-muted">
          Your points, streaks, and earned badges.
        </Text>
      </View>

      <Card variant="mint" className="gap-3">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="font-poppins-bold text-2xl text-phonix-dark">
              Level {lvlInfo.level}
            </Text>
            <Text className="font-poppins text-sm text-ink">
              {points} total points
            </Text>
          </View>
          <StreakBadge streak={streak} />
        </View>

        <View className="h-3 w-full overflow-hidden rounded-full bg-white">
          <View
            style={{ width: `${Math.round(lvlInfo.progress * 100)}%` }}
            className="h-full rounded-full bg-phonix"
          />
        </View>

        <Text className="font-poppins text-xs text-phonix-dark">
          {Math.max(0, lvlInfo.nextLevelPoints - points)} pts to Level{" "}
          {lvlInfo.level + 1} · Best streak: {bestStreak} days
        </Text>
      </Card>

      <View className="gap-3">
        <Text className="font-poppins-semibold text-base text-ink">
          Badges ({Object.keys(earnedBadges).length} / {ALL_BADGES.length})
        </Text>
        {badgeRows.map((row, idx) => (
          <View key={idx} className="flex-row gap-3">
            {row.map((badge) => (
              <BadgeCard
                key={badge.id}
                badge={badge}
                earnedAt={earnedBadges[badge.id]}
              />
            ))}
            {row.length === 1 ? <View className="flex-1" /> : null}
          </View>
        ))}
      </View>
    </Screen>
  );
}
