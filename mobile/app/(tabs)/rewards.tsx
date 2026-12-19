import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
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
        <AppText variant="title" className="text-ink">
          Rewards
        </AppText>
        <AppText className=" text-base text-ink">
          Your points, streaks, and earned badges.
        </AppText>
      </View>

      <Card variant="mint" className="gap-3">
        <View className="flex-row items-center justify-between">
          <View>
            <AppText variant="sub" className="text-primary">
              Level {lvlInfo.level}
            </AppText>
            <AppText className=" text-sm text-ink">
              {points} total points
            </AppText>
          </View>
          <StreakBadge streak={streak} />
        </View>

        <View className="h-3 w-full overflow-hidden rounded-full bg-bg">
          <View
            style={{ width: `${Math.round(lvlInfo.progress * 100)}%` }}
            className="h-full rounded-full bg-primary"
          />
        </View>

        <AppText variant="caption" className="text-primary">
          {Math.max(0, lvlInfo.nextLevelPoints - points)} pts to Level{" "}
          {lvlInfo.level + 1} / Best streak: {bestStreak} days
        </AppText>
      </Card>

      <View className="gap-3">
        <AppText variant="sub" className="text-ink">
          Badges ({Object.keys(earnedBadges).length} / {ALL_BADGES.length})
        </AppText>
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
