import { useState } from "react";
import {
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { RecommendationCard } from "../components/RecommendationCard";
import { buildMapRegion } from "../lib/maps";
import { colors, radii, shadow, spacing } from "../lib/theme";
import {
  ParkingRecommendation,
  RecommendationResponse,
  SearchFilters,
} from "../../shared/types";

interface MapScreenProps {
  filters: SearchFilters;
  response: RecommendationResponse;
  selectedRecommendationId?: string;
  onBack: () => void;
  onOpenDetail: (recommendation: ParkingRecommendation) => void;
}

export function MapScreen({
  response,
  selectedRecommendationId,
  onBack,
  onOpenDetail,
}: MapScreenProps) {
  const [selectedId, setSelectedId] = useState(
    selectedRecommendationId ?? response.recommendations[0]?.id ?? "",
  );
  const selectedRecommendation =
    response.recommendations.find((item) => item.id === selectedId) ??
    response.recommendations[0];
  const nativeMaps = Platform.OS === "web" ? null : require("react-native-maps");
  const MapView = nativeMaps?.default as React.ComponentType<any> | undefined;
  const Marker = nativeMaps?.Marker as React.ComponentType<any> | undefined;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.headerRow}>
        <Pressable style={styles.ghostButton} onPress={onBack}>
          <Text style={styles.ghostButtonText}>Back</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Map</Text>
        <View style={styles.headerSpacer} />
      </View>

      {Platform.OS === "web" || !MapView || !Marker ? (
        <View style={styles.webFallback}>
          <Text style={styles.webFallbackTitle}>Map preview is native-only in this MVP</Text>
          <Text style={styles.webFallbackCopy}>
            Open the app on iOS or Android to see the destination and the selected bays on a
            live map.
          </Text>
        </View>
      ) : (
        <MapView
          initialRegion={buildMapRegion(response.destination, response.recommendations)}
          style={styles.map}
        >
          <Marker
            coordinate={{
              latitude: response.destination.latitude,
              longitude: response.destination.longitude,
            }}
            pinColor={colors.accent}
            title={response.destination.label}
            description="Destination"
          />

          {response.recommendations.map((recommendation) => (
            <Marker
              key={recommendation.id}
              coordinate={recommendation.coordinate}
              pinColor={
                recommendation.id === selectedId ? colors.primary : colors.gold
              }
              title={recommendation.title}
              description={recommendation.restrictionSummary}
              onPress={() => setSelectedId(recommendation.id)}
            />
          ))}
        </MapView>
      )}

      {selectedRecommendation ? (
        <View style={styles.bottomSheet}>
          <RecommendationCard
            recommendation={selectedRecommendation}
            onPress={() => onOpenDetail(selectedRecommendation)}
            onPressMap={() => onOpenDetail(selectedRecommendation)}
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: spacing.screen,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.screen,
    marginBottom: 12,
  },
  ghostButton: {
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  ghostButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
  headerTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
  },
  headerSpacer: {
    width: 74,
  },
  map: {
    flex: 1,
  },
  bottomSheet: {
    padding: spacing.screen,
    backgroundColor: colors.background,
  },
  webFallback: {
    flex: 1,
    marginHorizontal: spacing.screen,
    marginBottom: spacing.screen,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    ...shadow,
  },
  webFallbackTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "900",
    textAlign: "center",
  },
  webFallbackCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
});
