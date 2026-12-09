import { X } from "lucide-react-native";
import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { colors } from "@/constants/colors";
import { useAuth } from "@/hooks/useAuth";
import { isValidEmail } from "@/utils/validation";

type ForgotPasswordModalProps = {
  initialEmail?: string;
  onClose: () => void;
};

export function ForgotPasswordModal({
  initialEmail = "",
  onClose,
}: ForgotPasswordModalProps) {
  const { sendResetEmail } = useAuth();
  const [email, setEmail] = useState(initialEmail);
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSendReset() {
    setSubmitError(null);

    if (!isValidEmail(email)) {
      setFieldError("Please enter a valid email address.");
      return;
    }

    setFieldError(undefined);
    setLoading(true);
    try {
      await sendResetEmail(email);
      setSent(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Could not send reset email. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center bg-black/50 px-6">
        <View className="w-full max-w-md rounded-2xl bg-white p-6">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="font-poppins-bold text-xl text-ink">
              Reset password
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close reset password modal"
              onPress={onClose}
              className="h-12 w-12 items-center justify-center rounded-2xl active:bg-grey"
            >
              <X color={colors.ink} size={20} />
            </Pressable>
          </View>

          {sent ? (
            <View className="gap-4">
              <Card variant="mint">
                <Text className="font-poppins-medium text-sm leading-5 text-phonix-dark">
                  Password reset link sent to {email.trim().toLowerCase()}. Check
                  your inbox and spam folder.
                </Text>
              </Card>
              <Button label="Done" onPress={onClose} />
            </View>
          ) : (
            <View className="gap-4">
              <Text className="font-poppins text-sm leading-5 text-muted">
                Enter your account email and we will send you a password reset
                link.
              </Text>

              <Input
                label="Email"
                placeholder="you@example.com"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (fieldError) setFieldError(undefined);
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                error={fieldError}
              />

              {submitError ? (
                <Card variant="outline" className="border-error bg-red-50 p-4">
                  <Text className="font-poppins text-sm text-error">
                    {submitError}
                  </Text>
                </Card>
              ) : null}

              <Button
                label="Send reset link"
                onPress={() => void handleSendReset()}
                loading={loading}
              />
              <Button
                label="Cancel"
                variant="ghost"
                onPress={onClose}
                disabled={loading}
              />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
