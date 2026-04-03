import {
  DEFAULT_MAX_RESULTS,
  DEFAULT_STALE_MINUTES,
  MELBOURNE_TIME_ZONE,
} from "./constants";
import { estimatePriceForStay } from "./pricing";
import { evaluateStayLegality } from "./restrictions";
import {
  RecommendationEngineInput,
  RecommendationResponse,
  ParkingRecommendation,
} from "./types";
import {
  estimateDrivingDistanceMeters,
  estimateWalkingDistanceMeters,
  haversineDistanceMeters,
  isIsoTimestampStale,
  normalizeRange,
  roundTo,
  uniqueStrings,
} from "./utils";

function buildRecommendationTitle(streetName: string | null, bayId: string): string {
  return streetName ? streetName : `Parking bay ${bayId}`;
}

function buildRecommendationSubtitle(areaName: string | null, restrictionSummary: string | null): string {
  return uniqueStrings([areaName, restrictionSummary]).join(" • ");
}

export function generateRecommendations(
  input: RecommendationEngineInput,
): RecommendationResponse {
  const now = input.now ?? new Date();
  const staleThresholdMinutes = input.staleThresholdMinutes ?? DEFAULT_STALE_MINUTES;
  const warnings = [...(input.baseWarnings ?? [])];
  const durationMinutes = Math.max(15, Math.round(input.filters.durationHours * 60));
  const eligible: ParkingRecommendation[] = [];

  input.parkingBays.forEach((bay) => {
    if (bay.status !== "available") {
      return;
    }

    const legality = evaluateStayLegality(
      bay,
      durationMinutes,
      now,
      MELBOURNE_TIME_ZONE,
    );

    if (!legality.isAllowed || !legality.isSuitableForGeneralParking) {
      return;
    }

    const directDistance = haversineDistanceMeters(bay.coordinate, input.filters.destination);
    const walkingDistance = estimateWalkingDistanceMeters(directDistance);

    if (
      input.filters.maxWalkingDistanceMeters !== null &&
      input.filters.maxWalkingDistanceMeters !== undefined &&
      walkingDistance > input.filters.maxWalkingDistanceMeters
    ) {
      return;
    }

    const priceEstimate = estimatePriceForStay(
      bay,
      durationMinutes,
      now,
      MELBOURNE_TIME_ZONE,
    );

    if (
      input.filters.maxBudget !== null &&
      input.filters.maxBudget !== undefined &&
      (priceEstimate.status !== "available" || (priceEstimate.total ?? Infinity) > input.filters.maxBudget)
    ) {
      return;
    }

    const stale = isIsoTimestampStale(bay.lastUpdated, now, staleThresholdMinutes);

    eligible.push({
      id: bay.bayId,
      bayId: bay.bayId,
      title: buildRecommendationTitle(bay.streetName, bay.bayId),
      subtitle: buildRecommendationSubtitle(bay.areaName, bay.restrictionSummary),
      coordinate: bay.coordinate,
      destinationDistanceMeters: Math.round(directDistance),
      estimatedWalkingDistanceMeters: walkingDistance,
      estimatedDrivingDistanceMeters: estimateDrivingDistanceMeters(directDistance),
      priceEstimate,
      restrictionSummary:
        bay.restrictionSummary ?? legality.activeRestrictionSummary ?? "Restriction summary unavailable",
      legality,
      liveAvailabilityStatus: bay.status,
      lastUpdated: bay.lastUpdated,
      stale,
      rankingScore: 0,
      bayType: bay.bayType,
      source: bay.sourceMode,
      warnings: [...bay.dataIssues, ...legality.warnings],
    });
  });

  const distanceValues = eligible.map((recommendation) => recommendation.estimatedWalkingDistanceMeters);
  const knownCostValues = eligible
    .map((recommendation) =>
      recommendation.priceEstimate.status === "available" ? recommendation.priceEstimate.total ?? null : null,
    )
    .filter((value): value is number => value !== null);
  const minDistance = Math.min(...distanceValues, 0);
  const maxDistance = Math.max(...distanceValues, 1);
  const minCost = Math.min(...knownCostValues, 0);
  const maxCost = Math.max(...knownCostValues, 1);

  const scored = eligible
    .map((recommendation) => {
      const normalizedDistance = normalizeRange(
        recommendation.estimatedWalkingDistanceMeters,
        minDistance,
        maxDistance,
      );
      const normalizedCost =
        recommendation.priceEstimate.status === "available"
          ? normalizeRange(recommendation.priceEstimate.total ?? maxCost, minCost, maxCost)
          : knownCostValues.length
            ? 1
            : 0.5;
      const priceUnknownPenalty =
        recommendation.priceEstimate.status === "available" ? 0 : 0.12;
      const stalePenalty = recommendation.stale ? 0.15 : 0;
      const rankingScore =
        input.filters.preferenceWeight * normalizedDistance +
        (1 - input.filters.preferenceWeight) * normalizedCost +
        priceUnknownPenalty +
        stalePenalty;

      return {
        ...recommendation,
        rankingScore: roundTo(rankingScore, 4),
      };
    })
    .sort((first, second) => first.rankingScore - second.rankingScore);

  if (input.sourceMode === "mock") {
    warnings.unshift("Using mock parking data for local testing.");
  }

  if (scored.some((recommendation) => recommendation.stale)) {
    warnings.push("Live parking data may be delayed.");
  }

  if (!scored.length) {
    warnings.push("No currently available bays matched the selected stay and filters.");
  }

  return {
    destination: input.filters.destination,
    generatedAt: now.toISOString(),
    source: {
      mode: input.sourceMode ?? "live",
      staleLiveData: scored.some((recommendation) => recommendation.stale),
      staleThresholdMinutes,
      datasetTimestamps: {
        sensors: input.datasetTimestamps?.sensors ?? null,
        bays: input.datasetTimestamps?.bays ?? null,
        restrictions: input.datasetTimestamps?.restrictions ?? null,
      },
    },
    warnings: uniqueStrings(warnings),
    recommendations: scored.slice(0, DEFAULT_MAX_RESULTS),
    totalCandidates: input.parkingBays.length,
    eligibleCandidates: scored.length,
  };
}
