import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Banner } from "../components/Banner";
import { RecommendationCard } from "../components/RecommendationCard";
import { colors, radii, shadow, spacing } from "../lib/theme";
import { RecommendationResponse, SearchFilters, ParkingRecommendation } from "../../shared/types";
import { formatHoursLabel, formatTimestamp } from "../../shared/utils";

interface ResultsScreenProps {
  filters: SearchFilters;
  response: RecommendationResponse;
  onBack: () => void;
  onOpenMap: (selectedRecommendationId?: string) => void;
  onOpenDetail: (recommendation: ParkingRecommendation) => void;
}

export function ResultsScreen({
  filters,
  response,
  onBack,
  onOpenMap,
  onOpenDetail,
}: ResultsScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Pressable style={styles.ghostButton} onPress={onBack}>
            <Text style={styles.ghostButtonText}>Back</Text>
          </Pressable>
          <Pressable style={styles.primaryButton} onPress={() => onOpenMap()}>
            <Text style={styles.primaryButtonText}>Map view</Text>
          </Pressable>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.eyebrow}>Top recommendations</Text>
          <Text style={styles.title}>{response.destination.label}</Text>
          <Text style={styles.subtitle}>{response.destination.address}</Text>

          <View style={styles.summaryChips}>
            <View style={styles.summaryChip}>
              <Text style={styles.summaryChipText}>
                Stay: {formatHoursLabel(filters.durationHours)}
              </Text>
            </View>
            <View style={styles.summaryChip}>
              <Text style={styles.summaryChipText}>
                Source: {response.source.mode === "live" ? "Live" : "Mock"}
              </Text>
            </View>
            <View style={styles.summaryChip}>
              <Text style={styles.summaryChipText}>
                Updated: {formatTimestamp(response.generatedAt)}
              </Text>
            </View>
          </View>
        </View>

        {response.warnings.map((warning) => (
          <Banner
            key={warning}
            tone={warning.toLowerCase().includes("delayed") ? "warning" : "info"}
            message={warning}
          />
        ))}

        {response.recommendations.length ? (
          <View style={styles.listColumn}>
            {response.recommendations.map((recommendation) => (
              <RecommendationCard
                key={recommendation.id}
                recommendation={recommendation}
                onPress={() => onOpenDetail(recommendation)}
                onPressMap={() => onOpenMap(recommendation.id)}
              />
            ))}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No bays matched this search</Text>
            <Text style={styles.emptyCopy}>
              Try shortening the duration, relaxing your budget or walking distance
              filters, or switching to balanced ranking.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.screen,
    paddingBottom: 32,
    gap: spacing.section,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  ghostButton: {
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  ghostButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
  primaryButton: {
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  primaryButtonText: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: "800",
  },
  summaryCard: {
    borderRadius: 32,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
    gap: 10,
    ...shadow,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  title: {
    color: colors.text,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "900",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  summaryChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 6,
  },
  summaryChip: {
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  summaryChipText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
  },
  listColumn: {
    gap: 14,
  },
  emptyCard: {
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 8,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800",
  },
  emptyCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
});
