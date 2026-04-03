import { Linking, Platform } from "react-native";

import { DestinationSuggestion, ParkingRecommendation } from "../../shared/types";

export function buildMapRegion(
  destination: DestinationSuggestion,
  recommendations: ParkingRecommendation[],
) {
  const coordinates = [destination, ...recommendations.map((item) => item.coordinate)];
  const latitudes = coordinates.map((coordinate) => coordinate.latitude);
  const longitudes = coordinates.map((coordinate) => coordinate.longitude);
  const minLatitude = Math.min(...latitudes);
  const maxLatitude = Math.max(...latitudes);
  const minLongitude = Math.min(...longitudes);
  const maxLongitude = Math.max(...longitudes);

  return {
    latitude: (minLatitude + maxLatitude) / 2,
    longitude: (minLongitude + maxLongitude) / 2,
    latitudeDelta: Math.max(0.02, (maxLatitude - minLatitude) * 1.9),
    longitudeDelta: Math.max(0.02, (maxLongitude - minLongitude) * 1.9),
  };
}

export async function openRecommendationInMaps(
  recommendation: ParkingRecommendation,
): Promise<void> {
  const { latitude, longitude } = recommendation.coordinate;
  const encodedLabel = encodeURIComponent(recommendation.title);
  const url =
    Platform.OS === "ios"
      ? `http://maps.apple.com/?daddr=${latitude},${longitude}&q=${encodedLabel}`
      : `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=driving`;

  await Linking.openURL(url);
}
