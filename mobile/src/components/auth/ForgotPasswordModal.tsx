import { X } from "lucide-react-native";
import { useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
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
      <View className="flex-1 items-center justify-center bg-ink/50 px-6">
        <View className="w-full max-w-md rounded-[22px] border-[1.5px] border-soft/40 bg-bg p-6">
          <View className="mb-4 flex-row items-center justify-between">
            <AppText variant="sub" className="text-ink">
              Reset password
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close reset password modal"
              onPress={onClose}
              className="h-12 w-12 items-center justify-center rounded-2xl active:bg-primary/10"
            >
              <X color={colors.ink} size={20} />
            </Pressable>
          </View>

          {sent ? (
            <View className="gap-4">
              <Card variant="mint">
                <AppText className="text-base leading-6 text-primary">
                  Password reset link sent to {email.trim().toLowerCase()}. Check
                  your inbox and spam folder.
                </AppText>
              </Card>
              <Button label="Done" onPress={onClose} />
            </View>
          ) : (
            <View className="gap-4">
              <AppText className="text-base leading-6 text-ink">
                Enter your account email and we will send you a password reset
                link.
              </AppText>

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
                <Card variant="outline" className="border-soft/40 p-4">
                  <AppText className="text-base text-ink">
                    {submitError}
                  </AppText>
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
