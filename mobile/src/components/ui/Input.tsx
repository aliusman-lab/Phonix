import { Eye, EyeOff } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";
import { colors } from "@/constants/colors";

type InputProps = Omit<TextInputProps, "className"> & {
  label: string;
  error?: string;
  className?: string;
};

export function Input({
  label,
  error,
  secureTextEntry,
  className = "",
  ...props
}: InputProps) {
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));
  const isPasswordField = Boolean(secureTextEntry);

  return (
    <View className={`gap-2 ${className}`}>
      <Text className="font-poppins-medium text-sm text-ink">{label}</Text>
      <View
        className={`min-h-12 flex-row items-center rounded-2xl border bg-grey ${
          error ? "border-error" : "border-grey"
        }`}
      >
        <TextInput
          className="flex-1 px-4 py-3 font-poppins text-base text-ink"
          placeholderTextColor={colors.muted}
          accessibilityLabel={label}
          secureTextEntry={isPasswordField ? hidden : false}
          {...props}
        />
        {isPasswordField ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? `Show ${label}` : `Hide ${label}`}
            onPress={() => setHidden((prev) => !prev)}
            className="min-h-12 min-w-12 items-center justify-center rounded-2xl"
          >
            {hidden ? (
              <Eye color={colors.muted} size={20} />
            ) : (
              <EyeOff color={colors.phonix.dark} size={20} />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text className="font-poppins text-sm text-error">{error}</Text>
      ) : null}
    </View>
  );
}
