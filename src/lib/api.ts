import {
  buildMockRecommendationResponse,
  searchMockDestinations,
} from "../../shared/mock-data";
import {
  DestinationSuggestion,
  RecommendationResponse,
  SearchFilters,
} from "../../shared/types";
import { uniqueStrings } from "../../shared/utils";

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";
const forceMockMode = process.env.EXPO_PUBLIC_USE_MOCK_DATA === "true";

async function requestJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const response = await fetch(input, init);

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return (await response.json()) as T;
}

function hasApiBaseUrl(): boolean {
  return Boolean(apiBaseUrl);
}

export function isMockModeEnabled(): boolean {
  return forceMockMode || !hasApiBaseUrl();
}

export async function searchDestinationSuggestions(
  query: string,
): Promise<DestinationSuggestion[]> {
  const trimmed = query.trim();

  if (trimmed.length < 2) {
    return [];
  }

  if (!hasApiBaseUrl()) {
    return searchMockDestinations(trimmed);
  }

  try {
    const url = new URL("/api/geocode", apiBaseUrl);
    url.searchParams.set("query", trimmed);
    const payload = await requestJson<{ results: DestinationSuggestion[] }>(
      url.toString(),
    );

    return payload.results.length ? payload.results : searchMockDestinations(trimmed);
  } catch {
    return searchMockDestinations(trimmed);
  }
}

export async function resolveDestination(
  query: string,
): Promise<DestinationSuggestion | null> {
  const suggestions = await searchDestinationSuggestions(query);
  return suggestions[0] ?? null;
}

export async function fetchRecommendations(
  filters: SearchFilters,
): Promise<RecommendationResponse> {
  if (isMockModeEnabled()) {
    return buildMockRecommendationResponse(filters);
  }

  try {
    return await requestJson<RecommendationResponse>(
      new URL("/api/recommendations", apiBaseUrl).toString(),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(filters),
      },
    );
  } catch {
    const fallback = buildMockRecommendationResponse(filters);

    return {
      ...fallback,
      warnings: uniqueStrings([
        "Live API unavailable, showing bundled sample data.",
        ...fallback.warnings,
      ]),
    };
  }
}
