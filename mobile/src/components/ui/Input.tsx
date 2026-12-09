import { Text, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";
import { colors } from "@/constants/colors";

type InputProps = Omit<TextInputProps, "className"> & {
  label: string;
  error?: string;
  className?: string;
};

export function Input({ label, error, className = "", ...props }: InputProps) {
  return (
    <View className={`gap-2 ${className}`}>
      <Text className="font-poppins-medium text-sm text-ink">{label}</Text>
      <TextInput
        className={`min-h-12 rounded-2xl border bg-grey px-4 font-poppins text-base text-ink ${
          error ? "border-error" : "border-grey"
        }`}
        placeholderTextColor={colors.muted}
        accessibilityLabel={label}
        {...props}
      />
      {error ? (
        <Text className="font-poppins text-sm text-error">{error}</Text>
      ) : null}
    </View>
  );
}
