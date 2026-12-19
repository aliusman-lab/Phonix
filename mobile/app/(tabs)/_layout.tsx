import {
  BookOpen,
  ChartNoAxesColumnIncreasing,
  Gift,
  House,
  UserRound,
  Users,
} from "lucide-react-native";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/constants/colors";
import { useAuth } from "@/hooks/useAuth";

const tabIcons = {
  learners: Users,
  home: House,
  lessons: BookOpen,
  progress: ChartNoAxesColumnIncreasing,
  rewards: Gift,
  profile: UserRound,
} as const;

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const isSupervisor =
    profile?.role === "parent" || profile?.role === "therapist";

  return (
    <Tabs
      screenOptions={({ route }) => {
        const Icon = tabIcons[route.name as keyof typeof tabIcons];

        return {
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.ink,
          tabBarStyle: {
            backgroundColor: colors.bg,
            borderTopColor: colors.soft,
            borderTopWidth: 1,
            height: 64 + insets.bottom,
            paddingBottom: Math.max(insets.bottom, 8),
            paddingTop: 8,
          },
          tabBarItemStyle: { minHeight: 48 },
          tabBarLabelStyle: {
            fontFamily: "Poppins_600SemiBold",
            fontSize: 11,
          },
          tabBarIcon: ({ color, size }) =>
            Icon ? <Icon color={color} size={size} /> : null,
        };
      }}
    >
      <Tabs.Screen
        name="learners"
        options={{ title: "Learners", href: isSupervisor ? undefined : null }}
      />
      <Tabs.Screen
        name="home"
        options={{ title: "Home", href: isSupervisor ? null : undefined }}
      />
      <Tabs.Screen
        name="lessons"
        options={{ title: "Lessons", href: isSupervisor ? null : undefined }}
      />
      <Tabs.Screen
        name="progress"
        options={{ title: "Progress", href: isSupervisor ? null : undefined }}
      />
      <Tabs.Screen
        name="rewards"
        options={{ title: "Rewards", href: isSupervisor ? null : undefined }}
      />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
