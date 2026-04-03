import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Banner } from "../components/Banner";
import { openRecommendationInMaps } from "../lib/maps";
import { colors, radii, shadow, spacing } from "../lib/theme";
import { DestinationSuggestion, ParkingRecommendation } from "../../shared/types";
import {
  formatCurrency,
  formatDistance,
  formatRelativeUpdated,
} from "../../shared/utils";

interface SpotDetailScreenProps {
  destination: DestinationSuggestion;
  recommendation: ParkingRecommendation;
  onBack: () => void;
  onOpenMap: () => void;
}

export function SpotDetailScreen({
  destination,
  recommendation,
  onBack,
  onOpenMap,
}: SpotDetailScreenProps) {
  const showPrice =
    recommendation.priceEstimate.status === "available" &&
    recommendation.priceEstimate.total !== undefined;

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
          <Pressable style={styles.primaryButton} onPress={onOpenMap}>
            <Text style={styles.primaryButtonText}>Map</Text>
          </Pressable>
        </View>

        <View style={styles.heroCard}>
          <Text style={styles.eyebrow}>Spot detail</Text>
          <Text style={styles.title}>{recommendation.title}</Text>
          <Text style={styles.subtitle}>{recommendation.subtitle}</Text>
          <Text style={styles.destinationText}>Destination: {destination.label}</Text>
        </View>

        <View style={styles.metricRow}>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Estimated walk</Text>
            <Text style={styles.metricValue}>
              {formatDistance(recommendation.estimatedWalkingDistanceMeters)}
            </Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Estimated drive</Text>
            <Text style={styles.metricValue}>
              {formatDistance(recommendation.estimatedDrivingDistanceMeters)}
            </Text>
          </View>
        </View>

        <View style={styles.metricCardLarge}>
          <Text style={styles.metricLabel}>Estimated price</Text>
          <Text style={styles.metricHeadline}>
            {showPrice
              ? formatCurrency(recommendation.priceEstimate.total ?? 0)
              : "Price estimate unavailable"}
          </Text>
          <Text style={styles.metricCopy}>
            {recommendation.priceEstimate.reason ??
              "Only explicit pricing from the source datasets is surfaced."}
          </Text>
        </View>

        <View style={styles.detailCard}>
          <Text style={styles.sectionTitle}>Restriction summary</Text>
          <Text style={styles.bodyCopy}>{recommendation.restrictionSummary}</Text>

          <Text style={styles.sectionTitle}>Legality check</Text>
          <Text style={styles.bodyCopy}>{recommendation.legality.reason}</Text>

          <Text style={styles.sectionTitle}>Live status</Text>
          <Text style={styles.bodyCopy}>
            {recommendation.liveAvailabilityStatus} •{" "}
            {formatRelativeUpdated(recommendation.lastUpdated)}
          </Text>
        </View>

        {recommendation.warnings.map((warning) => (
          <Banner
            key={warning}
            tone={warning.toLowerCase().includes("delayed") ? "warning" : "info"}
            message={warning}
          />
        ))}

        <Pressable style={styles.primaryCta} onPress={() => void openRecommendationInMaps(recommendation)}>
          <Text style={styles.primaryCtaText}>Open in Maps</Text>
        </Pressable>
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
  heroCard: {
    borderRadius: 32,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
    gap: 10,
    ...shadow,
  },
  eyebrow: {
    color: colors.gold,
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
  destinationText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "700",
  },
  metricRow: {
    flexDirection: "row",
    gap: 12,
  },
  metricCard: {
    flex: 1,
    borderRadius: radii.medium,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 4,
  },
  metricCardLarge: {
    borderRadius: radii.card,
    backgroundColor: colors.primary,
    padding: 20,
    gap: 6,
  },
  metricLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  metricValue: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "900",
  },
  metricHeadline: {
    color: colors.surface,
    fontSize: 28,
    fontWeight: "900",
  },
  metricCopy: {
    color: "#ddf4f1",
    fontSize: 13,
    lineHeight: 19,
  },
  detailCard: {
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 10,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
    marginTop: 6,
  },
  bodyCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  primaryCta: {
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
  },
  primaryCtaText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: "900",
  },
});
