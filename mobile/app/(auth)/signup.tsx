import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { RoleSelector } from "@/components/auth/RoleSelector";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { useAuth } from "@/hooks/useAuth";
import type { UserRole } from "@/types";
import { isValidEmail } from "@/utils/validation";

type SignupFieldErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  role?: string;
};

export default function SignupScreen() {
  const { signUp } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<UserRole | null>(null);
  const [fieldErrors, setFieldErrors] = useState<SignupFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function validate(): boolean {
    const nextErrors: SignupFieldErrors = {};

    if (!name.trim()) {
      nextErrors.name = "Please enter your name.";
    }

    if (!isValidEmail(email)) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    }

    if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    if (!role) {
      nextErrors.role = "Please choose your role.";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSignup() {
    setFormError(null);
    if (!validate() || !role) {
      return;
    }

    setLoading(true);
    try {
      await signUp(name, email, password, role);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Could not create your account. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <View className="gap-2">
        <AppText variant="title" className="text-ink">
          Create your account
        </AppText>
        <AppText className=" text-base leading-6 text-ink">
          Set up your profile to start practising with Phonix.
        </AppText>
      </View>

      <View className="gap-4">
        <Input
          label="Full name"
          placeholder="Ali Usman"
          value={name}
          onChangeText={(text) => {
            setName(text);
            if (fieldErrors.name) {
              setFieldErrors((prev) => ({ ...prev, name: undefined }));
            }
          }}
          autoCapitalize="words"
          autoComplete="name"
          error={fieldErrors.name}
        />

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
          placeholder="At least 6 characters"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({ ...prev, password: undefined }));
            }
          }}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          error={fieldErrors.password}
        />

        <Input
          label="Confirm password"
          placeholder="Re-enter your password"
          value={confirmPassword}
          onChangeText={(text) => {
            setConfirmPassword(text);
            if (fieldErrors.confirmPassword) {
              setFieldErrors((prev) => ({
                ...prev,
                confirmPassword: undefined,
              }));
            }
          }}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          error={fieldErrors.confirmPassword}
        />

        <RoleSelector
          value={role}
          onChange={(selectedRole) => {
            setRole(selectedRole);
            if (fieldErrors.role) {
              setFieldErrors((prev) => ({ ...prev, role: undefined }));
            }
          }}
          error={fieldErrors.role}
        />
      </View>

      {formError ? (
        <Card variant="outline" className="border-soft/40 p-4">
          <AppText className="text-base text-ink">{formError}</AppText>
        </Card>
      ) : null}

      <View className="gap-3 pt-1">
        <Button
          label="Create account"
          onPress={() => void handleSignup()}
          loading={loading}
        />
        <Button
          label="Already have an account? Log in"
          variant="ghost"
          onPress={() => router.replace("/(auth)/login")}
          disabled={loading}
        />
      </View>
    </Screen>
  );
}
