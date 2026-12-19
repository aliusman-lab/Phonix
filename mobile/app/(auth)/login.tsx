import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { ForgotPasswordModal } from "@/components/auth/ForgotPasswordModal";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { APP_NAME } from "@/constants/config";
import { useAuth } from "@/hooks/useAuth";
import { isValidEmail } from "@/utils/validation";

type LoginFieldErrors = {
  email?: string;
  password?: string;
};

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resetVisible, setResetVisible] = useState(false);

  function validate(): boolean {
    const nextErrors: LoginFieldErrors = {};

    if (!isValidEmail(email)) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Please enter your password.";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleLogin() {
    setFormError(null);
    if (!validate()) {
      return;
    }

    setLoading(true);
    try {
      await signIn(email, password);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Could not log in. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen className="justify-center">
      <View className="gap-2">
        <AppText variant="title" className="text-ink">
          Welcome back to {APP_NAME}
        </AppText>
        <AppText className=" text-base leading-6 text-ink">
          Log in to continue your pronunciation practice.
        </AppText>
      </View>

      <View className="gap-4">
        <Input
          label="Email"
          placeholder="you@example.com"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            if (fieldErrors.email) {
              setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={fieldErrors.email}
        />

        <Input
          label="Password"
          placeholder="Enter your password"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({ ...prev, password: undefined }));
            }
          }}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="password"
          error={fieldErrors.password}
        />

        <Pressable
          accessibilityRole="button"
          onPress={() => setResetVisible(true)}
          className="min-h-12 justify-center self-end rounded-2xl px-2 active:bg-primary/10"
        >
          <AppText variant="caption" className="text-primary">
            Forgot password?
          </AppText>
        </Pressable>
      </View>

      {formError ? (
        <Card variant="outline" className="border-soft/40 p-4">
          <AppText className="text-base text-ink">{formError}</AppText>
        </Card>
      ) : null}

      <View className="gap-3">
        <Button
          label="Log in"
          onPress={() => void handleLogin()}
          loading={loading}
        />
        <Button
          label="Create an account"
          variant="secondary"
          onPress={() => router.push("/(auth)/signup")}
          disabled={loading}
        />
      </View>

      {resetVisible ? (
        <ForgotPasswordModal
          initialEmail={email}
          onClose={() => setResetVisible(false)}
        />
      ) : null}
    </Screen>
  );
}
