import { DestinationSuggestion } from "../../shared/types";
import { getMockDestinations, searchMockDestinations } from "../../shared/mock-data";

const googlePlacesAutocompleteUrl = "https://places.googleapis.com/v1/places:autocomplete";
const googlePlacesBaseUrl = "https://places.googleapis.com/v1";
const melbourneBias = {
  circle: {
    center: {
      latitude: -37.8136,
      longitude: 144.9631,
    },
    radius: 40000,
  },
};

function toSuggestion(result: {
  place_id?: string | number;
  display_name?: string;
  lat?: string;
  lon?: string;
}): DestinationSuggestion | null {
  const latitude = Number.parseFloat(result.lat ?? "");
  const longitude = Number.parseFloat(result.lon ?? "");

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }

  const displayName = result.display_name ?? "Melbourne destination";
  const primaryLabel = displayName.split(",")[0]?.trim() || displayName;

  return {
    id: String(result.place_id ?? displayName),
    label: primaryLabel,
    address: displayName,
    latitude,
    longitude,
  };
}

interface GoogleAutocompleteResponse {
  suggestions?: Array<{
    placePrediction?: {
      place?: string;
      placeId?: string;
      text?: {
        text?: string;
      };
    };
  }>;
}

interface GooglePlacePrediction {
  place: string;
  placeId?: string;
  text?: {
    text?: string;
  };
}

interface GooglePlaceDetailsResponse {
  id?: string;
  displayName?: {
    text?: string;
  };
  formattedAddress?: string;
  location?: {
    latitude?: number;
    longitude?: number;
  };
}

async function fetchGooglePlaceDetails(
  placeResourceName: string,
  apiKey: string,
): Promise<DestinationSuggestion | null> {
  const response = await fetch(`${googlePlacesBaseUrl}/${placeResourceName}`, {
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "id,displayName,formattedAddress,location",
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Google Place Details responded with ${response.status}`);
  }

  const payload = (await response.json()) as GooglePlaceDetailsResponse;
  const latitude = payload.location?.latitude ?? null;
  const longitude = payload.location?.longitude ?? null;

  if (latitude === null || longitude === null) {
    return null;
  }

  const label = payload.displayName?.text ?? payload.formattedAddress ?? "Melbourne destination";
  const address = payload.formattedAddress ?? label;

  return {
    id: payload.id ?? placeResourceName,
    label,
    address,
    latitude,
    longitude,
  };
}

async function fetchGoogleAutocompleteSuggestions(
  query: string,
  apiKey: string,
): Promise<DestinationSuggestion[]> {
  const response = await fetch(googlePlacesAutocompleteUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "suggestions.placePrediction.place,suggestions.placePrediction.placeId,suggestions.placePrediction.text.text",
    },
    body: JSON.stringify({
      input: query,
      includedRegionCodes: ["au"],
      regionCode: "au",
      includeQueryPredictions: false,
      locationBias: melbourneBias,
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Google Autocomplete responded with ${response.status}`);
  }

  const payload = (await response.json()) as GoogleAutocompleteResponse;
  const predictions = payload.suggestions
    ?.map((item) => item.placePrediction)
    .filter((prediction): prediction is GooglePlacePrediction => Boolean(prediction?.place))
    .slice(0, 5) ?? [];

  const detailedSuggestions = await Promise.all(
    predictions.map(async (prediction) => {
      try {
        return await fetchGooglePlaceDetails(prediction.place, apiKey);
      } catch {
        return null;
      }
    }),
  );

  return detailedSuggestions.filter(
    (suggestion): suggestion is DestinationSuggestion => suggestion !== null,
  );
}

async function fetchNominatimSuggestions(query: string): Promise<DestinationSuggestion[]> {
  const baseUrl =
    process.env.PARKSMART_GEOCODER_BASE_URL ?? "https://nominatim.openstreetmap.org";
  const url = new URL("/search", baseUrl);

  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "5");
  url.searchParams.set("countrycodes", "au");
  url.searchParams.set(
    "q",
    query.toLowerCase().includes("melbourne")
      ? query
      : `${query}, Melbourne VIC Australia`,
  );

  const response = await fetch(url, {
    headers: {
      "User-Agent":
        process.env.PARKSMART_GEOCODER_USER_AGENT ??
        "ParkSmart Melbourne MVP (local development)",
      "Accept-Language": "en-AU",
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Geocoder responded with ${response.status}`);
  }

  const payload = (await response.json()) as Array<{
    place_id?: string | number;
    display_name?: string;
    lat?: string;
    lon?: string;
  }>;

  return payload
    .map((item) => toSuggestion(item))
    .filter((item): item is DestinationSuggestion => item !== null);
}

export async function geocodeDestinationQuery(query: string): Promise<DestinationSuggestion[]> {
  const trimmed = query.trim();

  if (!trimmed) {
    return [];
  }

  const fallback = searchMockDestinations(trimmed);
  const googleMapsApiKey = process.env.PARKSMART_GOOGLE_MAPS_API_KEY?.trim();

  try {
    if (googleMapsApiKey) {
      const googleResults = await fetchGoogleAutocompleteSuggestions(
        trimmed,
        googleMapsApiKey,
      );

      if (googleResults.length) {
        return googleResults;
      }
    }

    const nominatimResults = await fetchNominatimSuggestions(trimmed);
    return nominatimResults.length ? nominatimResults : fallback;
  } catch {
    return fallback.length ? fallback : getMockDestinations().slice(0, 3);
  }
}
