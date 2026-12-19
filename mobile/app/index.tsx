import { Redirect } from "expo-router";
import { useAuth } from "@/hooks/useAuth";

export default function IndexScreen() {
  const { user, profile, hasOnboarded } = useAuth();

  if (user) {
    const isSupervisor =
      profile?.role === "parent" || profile?.role === "therapist";
    return <Redirect href={isSupervisor ? "/(tabs)/learners" : "/(tabs)/home"} />;
  }

  return (
    <Redirect href={hasOnboarded ? "/(auth)/login" : "/(auth)/onboarding"} />
  );
}
