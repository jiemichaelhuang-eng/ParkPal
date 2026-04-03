import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { Banner } from "../components/Banner";
import {
  DurationChoice,
  DurationSelector,
} from "../components/DurationSelector";
import { PreferenceSlider } from "../components/PreferenceSlider";
import { SearchInput } from "../components/SearchInput";
import { fetchRecommendations, isMockModeEnabled, resolveDestination, searchDestinationSuggestions } from "../lib/api";
import { colors, radii, shadow, spacing } from "../lib/theme";
import { useDebouncedValue } from "../lib/useDebouncedValue";
import { ALL_DAY_DURATION_HOURS } from "../../shared/constants";
import {
  DestinationSuggestion,
  RecommendationResponse,
  SearchFilters,
  SortPreset,
} from "../../shared/types";

interface HomeScreenProps {
  initialFilters: SearchFilters | null;
  onResults: (filters: SearchFilters, response: RecommendationResponse) => void;
}

function getDurationChoice(hours: number | null | undefined): DurationChoice {
  if (hours === 1 || hours === 2 || hours === 4) {
    return hours;
  }

  if (hours === ALL_DAY_DURATION_HOURS) {
    return "all-day";
  }

  return "custom";
}

function parseOptionalNumber(value: string): number | null {
  const numeric = Number.parseFloat(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function derivePreset(weight: number): SortPreset {
  if (weight <= 0.2) {
    return "cheapest";
  }

  if (weight >= 0.8) {
    return "closest";
  }

  return "best-value";
}

export function HomeScreen({ initialFilters, onResults }: HomeScreenProps) {
  const [query, setQuery] = useState(initialFilters?.destination.label ?? "");
  const [selectedDestination, setSelectedDestination] = useState<DestinationSuggestion | null>(
    initialFilters?.destination ?? null,
  );
  const [suggestions, setSuggestions] = useState<DestinationSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [durationChoice, setDurationChoice] = useState<DurationChoice>(
    getDurationChoice(initialFilters?.durationHours),
  );
  const [customHoursText, setCustomHoursText] = useState(
    initialFilters && ![1, 2, 4, ALL_DAY_DURATION_HOURS].includes(initialFilters.durationHours)
      ? String(initialFilters.durationHours)
      : "",
  );
  const [preferenceWeight, setPreferenceWeight] = useState(
    initialFilters?.preferenceWeight ?? 0.5,
  );
  const [sortPreset, setSortPreset] = useState<SortPreset>(
    initialFilters?.sortPreset ?? derivePreset(initialFilters?.preferenceWeight ?? 0.5),
  );
  const [maxBudgetText, setMaxBudgetText] = useState(
    initialFilters?.maxBudget ? String(initialFilters.maxBudget) : "",
  );
  const [maxWalkingText, setMaxWalkingText] = useState(
    initialFilters?.maxWalkingDistanceMeters
      ? String(initialFilters.maxWalkingDistanceMeters)
      : "",
  );

  const debouncedQuery = useDebouncedValue(query, 250);

  useEffect(() => {
    let isCancelled = false;

    if (debouncedQuery.trim().length < 2) {
      setSuggestions([]);
      return () => undefined;
    }

    if (
      selectedDestination &&
      selectedDestination.label.toLowerCase() === debouncedQuery.trim().toLowerCase()
    ) {
      setSuggestions([]);
      return () => undefined;
    }

    setLoadingSuggestions(true);

    searchDestinationSuggestions(debouncedQuery)
      .then((results) => {
        if (!isCancelled) {
          setSuggestions(results);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setLoadingSuggestions(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [debouncedQuery, selectedDestination]);

  async function handleSearch() {
    setError(null);

    const durationHours =
      durationChoice === "custom"
        ? parseOptionalNumber(customHoursText)
        : durationChoice === "all-day"
          ? ALL_DAY_DURATION_HOURS
          : durationChoice;

    if (!durationHours || durationHours <= 0) {
      setError("Please choose a valid parking duration.");
      return;
    }

    setSearching(true);

    try {
      const destination = selectedDestination ?? (await resolveDestination(query));

      if (!destination) {
        setError("Please select a Melbourne destination from the suggestions.");
        return;
      }

      const filters: SearchFilters = {
        destination,
        durationHours,
        preferenceWeight,
        maxBudget: parseOptionalNumber(maxBudgetText),
        maxWalkingDistanceMeters: parseOptionalNumber(maxWalkingText),
        sortPreset,
      };

      const response = await fetchRecommendations(filters);
      onResults(filters, response);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong while searching for parking.",
      );
    } finally {
      setSearching(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.heroCard}>
            <View style={styles.heroOrbLarge} />
            <View style={styles.heroOrbSmall} />
            <Text style={styles.eyebrow}>ParkSmart Melbourne</Text>
            <Text style={styles.heroTitle}>Find a legal bay before you hit the block.</Text>
            <Text style={styles.heroCopy}>
              Search a destination, choose how long you plan to stay, then rank nearby
              bays by walking distance or price.
            </Text>
          </View>

          {isMockModeEnabled() ? (
            <Banner
              message="Parking recommendations are in mock mode. If your backend is running, destination search can still use live autocomplete."
            />
          ) : null}

          <View style={styles.panel}>
            <SearchInput
              query={query}
              selectedDestination={selectedDestination}
              suggestions={suggestions}
              isLoading={loadingSuggestions}
              onChangeText={(value) => {
                setQuery(value);
                setSelectedDestination(null);
              }}
              onSelectSuggestion={(suggestion) => {
                setSelectedDestination(suggestion);
                setQuery(suggestion.label);
                setSuggestions([]);
              }}
              onClearSelection={() => {
                setSelectedDestination(null);
                setQuery("");
                setSuggestions([]);
              }}
            />
          </View>

          <View style={styles.panel}>
            <DurationSelector
              selectedDuration={durationChoice}
              customHoursText={customHoursText}
              onSelectDuration={setDurationChoice}
              onChangeCustomHours={setCustomHoursText}
            />
          </View>

          <View style={styles.panel}>
            <PreferenceSlider
              value={preferenceWeight}
              activePreset={sortPreset}
              onChangeValue={(value) => {
                setPreferenceWeight(value);
                setSortPreset(derivePreset(value));
              }}
              onSelectPreset={(preset) => {
                setSortPreset(preset);
                setPreferenceWeight(
                  preset === "closest" ? 1 : preset === "cheapest" ? 0 : 0.5,
                );
              }}
            />
          </View>

          <View style={styles.panel}>
            <Text style={styles.sectionLabel}>Optional filters</Text>

            <View style={styles.inlineInputs}>
              <View style={styles.inlineField}>
                <Text style={styles.inlineLabel}>Max budget (AUD)</Text>
                <TextInput
                  keyboardType="decimal-pad"
                  placeholder="Any"
                  placeholderTextColor={colors.textMuted}
                  style={styles.inlineInput}
                  value={maxBudgetText}
                  onChangeText={setMaxBudgetText}
                />
              </View>

              <View style={styles.inlineField}>
                <Text style={styles.inlineLabel}>Max walk (m)</Text>
                <TextInput
                  keyboardType="number-pad"
                  placeholder="Any"
                  placeholderTextColor={colors.textMuted}
                  style={styles.inlineInput}
                  value={maxWalkingText}
                  onChangeText={setMaxWalkingText}
                />
              </View>
            </View>
          </View>

          {error ? <Banner tone="warning" message={error} /> : null}

          <Pressable
            style={[styles.searchButton, searching ? styles.searchButtonDisabled : null]}
            disabled={searching}
            onPress={handleSearch}
          >
            <Text style={styles.searchButtonText}>
              {searching ? "Finding bays…" : "Find parking"}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.screen,
    paddingBottom: 32,
    gap: spacing.section,
  },
  heroCard: {
    overflow: "hidden",
    borderRadius: 32,
    backgroundColor: colors.primary,
    padding: 24,
    gap: 10,
  },
  heroOrbLarge: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "#ffffff17",
    right: -35,
    top: -50,
  },
  heroOrbSmall: {
    position: "absolute",
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "#ffffff14",
    left: -20,
    bottom: -18,
  },
  eyebrow: {
    color: "#d6f7f3",
    fontSize: 13,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 1.2,
  },
  heroTitle: {
    color: colors.surface,
    fontSize: 31,
    lineHeight: 37,
    fontWeight: "900",
  },
  heroCopy: {
    color: "#daf2f0",
    fontSize: 15,
    lineHeight: 22,
  },
  panel: {
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 16,
    ...shadow,
  },
  sectionLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  inlineInputs: {
    flexDirection: "row",
    gap: 12,
  },
  inlineField: {
    flex: 1,
    gap: 8,
  },
  inlineLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },
  inlineInput: {
    height: 52,
    borderRadius: radii.medium,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 14,
    color: colors.text,
    fontSize: 16,
  },
  searchButton: {
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    paddingVertical: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  searchButtonDisabled: {
    opacity: 0.75,
  },
  searchButtonText: {
    color: colors.surface,
    fontSize: 17,
    fontWeight: "900",
  },
});
