import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { colors, radii, shadow } from "../lib/theme";
import { DestinationSuggestion } from "../../shared/types";

interface SearchInputProps {
  query: string;
  selectedDestination: DestinationSuggestion | null;
  suggestions: DestinationSuggestion[];
  isLoading: boolean;
  onChangeText: (value: string) => void;
  onSelectSuggestion: (suggestion: DestinationSuggestion) => void;
  onClearSelection: () => void;
}

export function SearchInput({
  query,
  selectedDestination,
  suggestions,
  isLoading,
  onChangeText,
  onSelectSuggestion,
  onClearSelection,
}: SearchInputProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>Destination</Text>
        {selectedDestination ? (
          <Pressable onPress={onClearSelection}>
            <Text style={styles.clearAction}>Clear</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.inputShell}>
        <TextInput
          autoCapitalize="words"
          autoCorrect={false}
          placeholder="Search an address or Melbourne landmark"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          value={query}
          onChangeText={onChangeText}
        />
      </View>

      {selectedDestination ? (
        <Text style={styles.caption}>Selected: {selectedDestination.address}</Text>
      ) : isLoading ? (
        <Text style={styles.caption}>Looking up Melbourne destinations…</Text>
      ) : null}

      {suggestions.length ? (
        <View style={styles.suggestionsCard}>
          {suggestions.map((suggestion) => (
            <Pressable
              key={suggestion.id}
              style={styles.suggestionItem}
              onPress={() => onSelectSuggestion(suggestion)}
            >
              <Text style={styles.suggestionLabel}>{suggestion.label}</Text>
              <Text style={styles.suggestionAddress}>{suggestion.address}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 10,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  clearAction: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "700",
  },
  inputShell: {
    borderRadius: radii.medium,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    ...shadow,
  },
  input: {
    height: 56,
    color: colors.text,
    fontSize: 16,
  },
  caption: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  suggestionsCard: {
    borderRadius: radii.medium,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  suggestionItem: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  suggestionLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 3,
  },
  suggestionAddress: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
});
