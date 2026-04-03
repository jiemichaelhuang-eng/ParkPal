import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radii, shadow } from "../lib/theme";
import { ParkingRecommendation } from "../../shared/types";
import {
  formatCurrency,
  formatDistance,
  formatRelativeUpdated,
} from "../../shared/utils";

interface RecommendationCardProps {
  recommendation: ParkingRecommendation;
  onPress: () => void;
  onPressMap: () => void;
}

function renderLegalChip(recommendation: ParkingRecommendation) {
  if (!recommendation.legality.isAllowed) {
    return (
      <View style={[styles.statusChip, styles.statusChipDanger]}>
        <Text style={[styles.statusChipText, styles.statusChipTextDanger]}>
          Not allowed
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.statusChip, styles.statusChipSuccess]}>
      <Text style={[styles.statusChipText, styles.statusChipTextSuccess]}>
        Stay allowed
      </Text>
    </View>
  );
}

export function RecommendationCard({
  recommendation,
  onPress,
  onPressMap,
}: RecommendationCardProps) {
  const showPrice =
    recommendation.priceEstimate.status === "available" &&
    recommendation.priceEstimate.total !== undefined;

  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>{recommendation.title}</Text>
          {recommendation.subtitle ? (
            <Text style={styles.subtitle}>{recommendation.subtitle}</Text>
          ) : null}
        </View>
        {renderLegalChip(recommendation)}
      </View>

      <View style={styles.metricRow}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Walk</Text>
          <Text style={styles.metricValue}>
            {formatDistance(recommendation.estimatedWalkingDistanceMeters)}
          </Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Drive</Text>
          <Text style={styles.metricValue}>
            {formatDistance(recommendation.estimatedDrivingDistanceMeters)}
          </Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Price</Text>
          <Text style={styles.metricValue}>
            {showPrice
              ? formatCurrency(recommendation.priceEstimate.total ?? 0)
              : "Unavailable"}
          </Text>
        </View>
      </View>

      <Text style={styles.restriction}>{recommendation.restrictionSummary}</Text>

      <View style={styles.footerRow}>
        <View>
          <Text style={styles.availability}>
            Live: {recommendation.liveAvailabilityStatus}
          </Text>
          <Text style={styles.updatedAt}>
            {formatRelativeUpdated(recommendation.lastUpdated)}
          </Text>
        </View>

        <Pressable style={styles.mapButton} onPress={onPressMap}>
          <Text style={styles.mapButtonText}>Map</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 14,
    ...shadow,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  headerCopy: {
    flex: 1,
    gap: 4,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  statusChip: {
    alignSelf: "flex-start",
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  statusChipSuccess: {
    backgroundColor: colors.successSoft,
  },
  statusChipDanger: {
    backgroundColor: colors.dangerSoft,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: "800",
  },
  statusChipTextSuccess: {
    color: colors.success,
  },
  statusChipTextDanger: {
    color: colors.danger,
  },
  metricRow: {
    flexDirection: "row",
    gap: 10,
  },
  metricCard: {
    flex: 1,
    borderRadius: radii.medium,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 4,
  },
  metricLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },
  metricValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  restriction: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  availability: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "800",
    textTransform: "capitalize",
    marginBottom: 2,
  },
  updatedAt: {
    color: colors.textMuted,
    fontSize: 12,
  },
  mapButton: {
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  mapButtonText: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: "800",
  },
});
