import {
  BookOpen,
  ChartNoAxesColumnIncreasing,
  Gift,
  House,
  UserRound,
} from "lucide-react-native";
import { Tabs } from "expo-router";
import { View } from "react-native";
import { BlurView } from "expo-blur";
import { AppText } from "@/components/ui/AppText";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/constants/colors";

const tabIcons = {
  home: House,
  lessons: BookOpen,
  progress: ChartNoAxesColumnIncreasing,
  rewards: Gift,
  profile: UserRound,
} as const;

const tabTitles = {
  home: "Home",
  lessons: "Lessons",
  progress: "Progress",
  rewards: "Rewards",
  profile: "Profile",
} as const;

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={({ route }) => {
        const Icon = tabIcons[route.name as keyof typeof tabIcons];
        const title = tabTitles[route.name as keyof typeof tabTitles];

        return {
          headerShown: false,
          tabBarShowLabel: false,
          tabBarAccessibilityLabel: title,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.ink,
          tabBarStyle: {
            position: "absolute",
            left: 16,
            right: 16,
            bottom: Math.max(insets.bottom, 10),
            height: 68,
            borderRadius: 28,
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.72)",
            backgroundColor: "rgba(255,255,255,0.72)",
            overflow: "hidden",
            shadowColor: "#002D72",
            shadowOpacity: 0.12,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 8 },
            elevation: 8,
            paddingBottom: 6,
            paddingTop: 6,
          },
          tabBarBackground: () => (
            <BlurView
              intensity={55}
              tint="light"
              style={{ flex: 1, borderRadius: 28 }}
            />
          ),
          tabBarItemStyle: { minHeight: 48 },
          tabBarIcon: ({ color, size, focused }) => (
              <View
                className={`min-w-14 items-center gap-0.5 rounded-2xl px-2 py-1 ${
                  focused ? "bg-primary/10" : ""
                }`}
              >
                <Icon color={color} size={size} />
                <AppText
                  variant="caption"
                  style={{ color }}
                  className="text-center"
                >
                  {title}
                </AppText>
              </View>
            ),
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
