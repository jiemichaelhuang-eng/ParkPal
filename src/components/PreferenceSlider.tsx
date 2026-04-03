import Slider from "@react-native-community/slider";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radii } from "../lib/theme";
import { SortPreset } from "../../shared/types";

interface PreferenceSliderProps {
  value: number;
  activePreset: SortPreset;
  onChangeValue: (value: number) => void;
  onSelectPreset: (preset: SortPreset) => void;
}

const presets: Array<{ label: string; value: SortPreset; sliderValue: number }> = [
  { label: "Cheapest", value: "cheapest", sliderValue: 0 },
  { label: "Best value", value: "best-value", sliderValue: 0.5 },
  { label: "Closest", value: "closest", sliderValue: 1 },
];

function describePreference(value: number): string {
  if (value <= 0.2) {
    return "Prioritising price";
  }

  if (value >= 0.8) {
    return "Prioritising distance";
  }

  return "Balanced ranking";
}

export function PreferenceSlider({
  value,
  activePreset,
  onChangeValue,
  onSelectPreset,
}: PreferenceSliderProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>Distance vs price</Text>
        <Text style={styles.helper}>{describePreference(value)}</Text>
      </View>

      <View style={styles.presetRow}>
        {presets.map((preset) => {
          const isActive = preset.value === activePreset;

          return (
            <Pressable
              key={preset.value}
              style={[styles.presetChip, isActive ? styles.presetChipActive : null]}
              onPress={() => {
                onSelectPreset(preset.value);
                onChangeValue(preset.sliderValue);
              }}
            >
              <Text
                style={[
                  styles.presetChipText,
                  isActive ? styles.presetChipTextActive : null,
                ]}
              >
                {preset.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.sliderShell}>
        <Text style={styles.edgeLabel}>Price</Text>
        <Slider
          minimumTrackTintColor={colors.primary}
          maximumTrackTintColor={colors.surfaceAlt}
          thumbTintColor={colors.accent}
          minimumValue={0}
          maximumValue={1}
          step={0.05}
          style={styles.slider}
          value={value}
          onValueChange={onChangeValue}
        />
        <Text style={styles.edgeLabel}>Distance</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 14,
  },
  headerRow: {
    gap: 4,
  },
  label: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  helper: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  presetRow: {
    flexDirection: "row",
    gap: 10,
  },
  presetChip: {
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetChipActive: {
    backgroundColor: colors.goldSoft,
    borderColor: colors.gold,
  },
  presetChipText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  presetChipTextActive: {
    color: colors.gold,
  },
  sliderShell: {
    alignItems: "center",
    gap: 8,
  },
  edgeLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  slider: {
    width: "100%",
    height: 36,
  },
});
