import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { colors, radii } from "../lib/theme";
import { ALL_DAY_DURATION_HOURS } from "../../shared/constants";

export type DurationChoice = 1 | 2 | 4 | "all-day" | "custom";

interface DurationSelectorProps {
  selectedDuration: DurationChoice;
  customHoursText: string;
  onSelectDuration: (value: DurationChoice) => void;
  onChangeCustomHours: (value: string) => void;
}

const durationOptions: Array<{ label: string; value: DurationChoice }> = [
  { label: "1 hour", value: 1 },
  { label: "2 hours", value: 2 },
  { label: "4 hours", value: 4 },
  { label: `All day (${ALL_DAY_DURATION_HOURS}h)`, value: "all-day" },
  { label: "Custom", value: "custom" },
];

export function DurationSelector({
  selectedDuration,
  customHoursText,
  onSelectDuration,
  onChangeCustomHours,
}: DurationSelectorProps) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>Stay duration</Text>
      <View style={styles.optionsRow}>
        {durationOptions.map((option) => {
          const isActive = option.value === selectedDuration;

          return (
            <Pressable
              key={option.label}
              style={[styles.option, isActive ? styles.optionActive : null]}
              onPress={() => onSelectDuration(option.value)}
            >
              <Text
                style={[
                  styles.optionText,
                  isActive ? styles.optionTextActive : null,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {selectedDuration === "custom" ? (
        <View style={styles.customInputShell}>
          <TextInput
            keyboardType="decimal-pad"
            placeholder="Custom hours"
            placeholderTextColor={colors.textMuted}
            style={styles.customInput}
            value={customHoursText}
            onChangeText={onChangeCustomHours}
          />
          <Text style={styles.customSuffix}>hours</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 12,
  },
  label: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  optionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  option: {
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  optionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  optionText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  optionTextActive: {
    color: colors.surface,
  },
  customInputShell: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: radii.medium,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
  },
  customInput: {
    flex: 1,
    height: 52,
    color: colors.text,
    fontSize: 16,
  },
  customSuffix: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "600",
  },
});
