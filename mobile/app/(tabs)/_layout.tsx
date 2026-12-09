import {
  BookOpen,
  ChartNoAxesColumnIncreasing,
  Gift,
  House,
  UserRound,
} from "lucide-react-native";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/constants/colors";

const tabIcons = {
  home: House,
  lessons: BookOpen,
  progress: ChartNoAxesColumnIncreasing,
  rewards: Gift,
  profile: UserRound,
} as const;

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={({ route }) => {
        const Icon = tabIcons[route.name as keyof typeof tabIcons];

        return {
          headerShown: false,
          tabBarActiveTintColor: colors.phonix.DEFAULT,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: {
            backgroundColor: colors.white,
            borderTopColor: colors.grey,
            borderTopWidth: 1,
            height: 64 + insets.bottom,
            paddingBottom: Math.max(insets.bottom, 8),
            paddingTop: 8,
          },
          tabBarItemStyle: { minHeight: 48 },
          tabBarLabelStyle: {
            fontFamily: "Poppins_500Medium",
            fontSize: 11,
          },
          tabBarIcon: ({ color, size }) =>
            Icon ? <Icon color={color} size={size} /> : null,
        };
      }}
    >
      <Tabs.Screen name="home" options={{ title: "Home" }} />
      <Tabs.Screen name="lessons" options={{ title: "Lessons" }} />
      <Tabs.Screen name="progress" options={{ title: "Progress" }} />
      <Tabs.Screen name="rewards" options={{ title: "Rewards" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
