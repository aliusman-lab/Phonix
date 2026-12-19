import { Eye, EyeOff } from "lucide-react-native";
import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";
import { AppText } from "@/components/ui/AppText";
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
  onFocus,
  onBlur,
  style: inputStyle,
  ...props
}: InputProps) {
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));
  const [focused, setFocused] = useState(false);
  const isPasswordField = Boolean(secureTextEntry);

  return (
    <View className={`gap-2 ${className}`}>
      <AppText variant="caption" className="text-ink">
        {label}
      </AppText>
      <View
        className={`min-h-12 flex-row items-center rounded-2xl border-[1.5px] bg-transparent ${
          focused || error ? "border-primary" : "border-primary/40"
        }`}
      >
        <TextInput
          {...props}
          className="flex-1 px-4 py-3 text-base text-ink"
          style={[
            inputStyle,
            { fontFamily: "Inter_400Regular", fontSize: 16, lineHeight: 24 },
          ]}
          placeholderTextColor={colors.ink}
          accessibilityLabel={label}
          secureTextEntry={isPasswordField ? hidden : false}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
        />
        {isPasswordField ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? `Show ${label}` : `Hide ${label}`}
            onPress={() => setHidden((prev) => !prev)}
            className="min-h-12 min-w-12 items-center justify-center rounded-2xl"
          >
            {hidden ? (
              <Eye color={colors.ink} size={20} />
            ) : (
              <EyeOff color={colors.primary} size={20} />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" className="text-ink">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
