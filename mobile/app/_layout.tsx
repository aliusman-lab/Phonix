import "../../global.css";
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from "@expo-google-fonts/poppins";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, AppState, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { colors } from "@/constants/colors";
import { flushPendingAttempts } from "@/services/attempts";
import { flushPendingProgressWrites } from "@/services/progress";
import { useAuthStore } from "@/store/useAuthStore";
import { useProgressStore } from "@/store/useProgressStore";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const initializing = useAuthStore((state) => state.initializing);
  const hasOnboarded = useAuthStore((state) => state.hasOnboarded);
  const startAuthListener = useAuthStore((state) => state.startAuthListener);

  useEffect(() => {
    const unsubscribe = startAuthListener();
    return unsubscribe;
  }, [startAuthListener]);

  useEffect(() => {
    if (!user?.uid) {
      useProgressStore.getState().clear();
      return;
    }

    const unsubProgress = useProgressStore.getState().startListener(user.uid);
    void flushPendingAttempts(user.uid);
    if (profile) {
      void flushPendingProgressWrites(user.uid, profile);
    }

    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active" && user?.uid && profile) {
        void flushPendingProgressWrites(user.uid, profile);
      }
    });

    return () => {
      unsubProgress();
      sub.remove();
    };
  }, [profile, user?.uid]);

  const isReady =
    (fontsLoaded || Boolean(fontError)) &&
    !initializing &&
    hasOnboarded !== null;

  useEffect(() => {
    if (isReady) {
      void SplashScreen.hideAsync();
    }
  }, [isReady]);

  if (!isReady) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={colors.phonix.DEFAULT} />
      </View>
    );
  }

  const isAuthenticated = Boolean(user);
  const unauthenticatedRedirect = hasOnboarded
    ? "/(auth)/login"
    : "/(auth)/onboarding";

  return (
    <GestureHandlerRootView
      style={{ flex: 1, backgroundColor: colors.white }}
    >
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.white },
        }}
      >
        <Stack.Screen name="index" />

        <Stack.Protected guard={!isAuthenticated} redirectTo="/(tabs)/home">
          <Stack.Screen name="(auth)" />
        </Stack.Protected>

        <Stack.Protected
          guard={isAuthenticated}
          redirectTo={unauthenticatedRedirect}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="lesson/[soundId]" />
          <Stack.Screen name="practice/[wordId]" />
          <Stack.Screen name="result/[attemptId]" />
          <Stack.Screen name="session-summary" />
          <Stack.Screen name="dashboard/index" />
          <Stack.Screen name="dashboard/sounds" />
          <Stack.Screen name="settings" />
        </Stack.Protected>
      </Stack>
    </GestureHandlerRootView>
  );
}
