import { Redirect } from "expo-router";
import { useAuth } from "@/hooks/useAuth";

export default function IndexScreen() {
  const { user, hasOnboarded } = useAuth();

  if (user) {
    return <Redirect href="/(tabs)/home" />;
  }

  return (
    <Redirect href={hasOnboarded ? "/(auth)/login" : "/(auth)/onboarding"} />
  );
}
