import { GraduationCap, HeartHandshake, Stethoscope } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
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
      <AppText variant="sub" className="text-ink">
        I am a...
      </AppText>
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
                  ? "border-primary bg-primary/[0.02]"
                  : error
                    ? "border-primary bg-bg"
                    : "border-soft/40 bg-transparent active:bg-primary/10"
              }`}
            >
              <View
                className={`h-10 w-10 items-center justify-center rounded-xl ${
                  isSelected ? "bg-primary" : "bg-primary/10"
                }`}
              >
                <Icon
                  color={isSelected ? colors.onPrimary : colors.ink}
                  size={20}
                />
              </View>
              <View className="flex-1 gap-0.5">
                <AppText
                  variant="sub"
                  className={`${
                    isSelected ? "text-primary" : "text-ink"
                  }`}
                >
                  {option.title}
                </AppText>
                <AppText variant="caption" className="text-ink">
                  {option.description}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </View>
      {error ? (
        <AppText variant="caption" className="text-ink">{error}</AppText>
      ) : null}
    </View>
  );
}
