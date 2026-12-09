import { GraduationCap, HeartHandshake, Stethoscope } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import { colors } from "@/constants/colors";
import type { UserRole } from "@/types";

type RoleOption = {
  value: UserRole;
  title: string;
  description: string;
  Icon: typeof GraduationCap;
};

const ROLE_OPTIONS: readonly RoleOption[] = [
  {
    value: "learner",
    title: "Learner",
    description: "Practise English sounds and track your daily progress.",
    Icon: GraduationCap,
  },
  {
    value: "parent",
    title: "Parent",
    description: "Follow your child's practice streaks and progress.",
    Icon: HeartHandshake,
  },
  {
    value: "therapist",
    title: "Therapist",
    description: "Review learners' accuracy and target sound breakdowns.",
    Icon: Stethoscope,
  },
];

type RoleSelectorProps = {
  value: UserRole | null;
  onChange: (role: UserRole) => void;
  error?: string;
};

export function RoleSelector({ value, onChange, error }: RoleSelectorProps) {
  return (
    <View className="gap-2">
      <Text className="font-poppins-medium text-sm text-ink">I am a...</Text>
      <View className="gap-2.5">
        {ROLE_OPTIONS.map((option) => {
          const isSelected = value === option.value;
          const Icon = option.Icon;

          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              onPress={() => onChange(option.value)}
              className={`min-h-14 flex-row items-center gap-3.5 rounded-2xl border-2 px-4 py-3 ${
                isSelected
                  ? "border-phonix bg-phonix-mint"
                  : error
                    ? "border-error bg-white"
                    : "border-grey bg-white active:bg-grey"
              }`}
            >
              <View
                className={`h-10 w-10 items-center justify-center rounded-xl ${
                  isSelected ? "bg-phonix" : "bg-grey"
                }`}
              >
                <Icon
                  color={isSelected ? colors.white : colors.ink}
                  size={20}
                />
              </View>
              <View className="flex-1 gap-0.5">
                <Text
                  className={`font-poppins-semibold text-base ${
                    isSelected ? "text-phonix-dark" : "text-ink"
                  }`}
                >
                  {option.title}
                </Text>
                <Text className="font-poppins text-xs leading-4 text-muted">
                  {option.description}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      {error ? (
        <Text className="font-poppins text-sm text-error">{error}</Text>
      ) : null}
    </View>
  );
}
