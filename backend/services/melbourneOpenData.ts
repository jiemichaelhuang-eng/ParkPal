import { getMockDatasetBundle } from "../../shared/mock-data";
import { parseDurationMinutes } from "../../shared/restrictions";
import {
  DatasetBundle,
  NormalizedParkingBay,
  ParkingStatus,
  RestrictionWindow,
} from "../../shared/types";
import { coerceNumber, uniqueStrings } from "../../shared/utils";

type RawRecord = Record<string, unknown>;

interface CachedBundle {
  expiresAt: number;
  bundle: DatasetBundle;
}

interface NormalizedSensor {
  bayId: string | null;
  markerId: string | null;
  coordinate: { latitude: number; longitude: number } | null;
  status: ParkingStatus;
  lastUpdated: string | null;
}

interface NormalizedBayMetadata {
  markerId: string;
  coordinate: { latitude: number; longitude: number } | null;
  streetName: string | null;
  areaName: string | null;
}

interface NormalizedRestriction {
  bayId: string;
  summary: string | null;
  bayType: string | null;
  windows: RestrictionWindow[];
}

const DATASET_IDS = {
  sensors: "on-street-parking-bay-sensors",
  bays: "on-street-parking-bays",
  restrictions: "on-street-car-park-bay-restrictions",
};

let cache: CachedBundle | null = null;

function normalizeFieldName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function createLookup(record: RawRecord): Map<string, unknown> {
  const lookup = new Map<string, unknown>();
  Object.entries(record).forEach(([key, value]) => {
    lookup.set(normalizeFieldName(key), value);
  });
  return lookup;
}

function getField(lookup: Map<string, unknown>, candidates: string[]): unknown {
  for (const candidate of candidates) {
    const value = lookup.get(normalizeFieldName(candidate));

    if (value !== undefined && value !== null && `${value}`.trim() !== "") {
      return value;
    }
  }

  return null;
}

function normalizeStatus(value: unknown): ParkingStatus {
  if (typeof value === "number") {
    if (value === 0) {
      return "available";
    }

    if (value === 1) {
      return "occupied";
    }
  }

  const normalized = `${value ?? ""}`.trim().toLowerCase();

  if (
    ["available", "vacant", "unoccupied", "free", "not present"].some((token) =>
      normalized.includes(token),
    )
  ) {
    return "available";
  }

  if (
    ["occupied", "present", "taken", "busy"].some((token) =>
      normalized.includes(token),
    )
  ) {
    return "occupied";
  }

  return "unknown";
}

function extractCoordinate(lookup: Map<string, unknown>): {
  latitude: number;
  longitude: number;
} | null {
  const latitude = coerceNumber(
    getField(lookup, ["latitude", "lat", "y", "geo_point_2d_lat"]),
  );
  const longitude = coerceNumber(
    getField(lookup, ["longitude", "lon", "lng", "x", "geo_point_2d_lon"]),
  );

  if (latitude !== null && longitude !== null) {
    return { latitude, longitude };
  }

  const geoPoint = getField(lookup, ["location", "geo_point_2d", "coordinates"]);

  if (Array.isArray(geoPoint) && geoPoint.length >= 2) {
    const maybeLatitude = coerceNumber(geoPoint[0]);
    const maybeLongitude = coerceNumber(geoPoint[1]);

    if (maybeLatitude !== null && maybeLongitude !== null) {
      return { latitude: maybeLatitude, longitude: maybeLongitude };
    }
  }

  if (typeof geoPoint === "string" && geoPoint.includes(",")) {
    const [first, second] = geoPoint.split(",");
    const maybeLatitude = coerceNumber(first);
    const maybeLongitude = coerceNumber(second);

    if (maybeLatitude !== null && maybeLongitude !== null) {
      return { latitude: maybeLatitude, longitude: maybeLongitude };
    }
  }

  if (geoPoint && typeof geoPoint === "object") {
    const geoObject = geoPoint as Record<string, unknown>;
    const maybeLatitude = coerceNumber(
      geoObject.lat ?? geoObject.latitude ?? geoObject.y,
    );
    const maybeLongitude = coerceNumber(
      geoObject.lon ?? geoObject.lng ?? geoObject.longitude ?? geoObject.x,
    );

    if (maybeLatitude !== null && maybeLongitude !== null) {
      return { latitude: maybeLatitude, longitude: maybeLongitude };
    }
  }

  return null;
}

function normalizeSensorRecord(record: RawRecord): NormalizedSensor | null {
  const lookup = createLookup(record);
  const markerId = getField(lookup, ["marker_id", "markerid", "marker"])?.toString() ?? null;
  const bayId =
    getField(lookup, ["bay_id", "bayid", "kerbsideid", "kerbside_id"])?.toString() ?? null;
  const lastUpdated =
    getField(lookup, ["lastupdated", "last_updated", "status_timestamp"])?.toString() ?? null;
  const coordinate = extractCoordinate(lookup);

  if (!coordinate) {
    return null;
  }

  return {
    bayId,
    markerId,
    coordinate,
    status: normalizeStatus(
      getField(lookup, ["status", "status_description", "sensorstatus", "occupancy"]),
    ),
    lastUpdated,
  };
}

function normalizeBayRecord(record: RawRecord): NormalizedBayMetadata | null {
  const lookup = createLookup(record);
  const markerId = getField(lookup, ["marker_id", "markerid", "marker"])?.toString();

  if (!markerId) {
    return null;
  }

  return {
    markerId,
    coordinate: extractCoordinate(lookup),
    streetName:
      getField(lookup, ["street_name", "streetname", "road_name", "roadname", "street"])
        ?.toString() ?? null,
    areaName:
      getField(lookup, ["area_name", "areaname", "suburb", "parking_zone", "zone"])
        ?.toString() ?? null,
  };
}

function normalizeBoolean(value: unknown): boolean | null {
  const normalized = `${value ?? ""}`.trim().toLowerCase();

  if (["true", "yes", "y", "1"].includes(normalized)) {
    return true;
  }

  if (["false", "no", "n", "0"].includes(normalized)) {
    return false;
  }

  return null;
}

function normalizeRestrictionRecord(record: RawRecord): NormalizedRestriction | null {
  const lookup = createLookup(record);
  const bayId = getField(lookup, ["bay_id", "bayid"])?.toString();

  if (!bayId) {
    return null;
  }

  const grouped = new Map<string, Partial<RestrictionWindow>>();

  Object.entries(record).forEach(([key, rawValue]) => {
    const normalizedKey = normalizeFieldName(key);
    const match = normalizedKey.match(
      /^(fromday|today|starttime|endtime|duration|typedesc|description|disabilityext|effectiveonph|exemption|payment|pricing|rate|fee|cost)(\d*)$/,
    );

    if (!match) {
      return;
    }

    const [, field, suffix] = match;
    const index = suffix || "1";
    const existing = grouped.get(index) ?? { index };

    if (field === "fromday" || field === "today") {
      existing[field === "fromday" ? "fromDay" : "toDay"] = coerceNumber(rawValue);
    } else if (field === "starttime") {
      existing.startTime = rawValue?.toString() ?? null;
    } else if (field === "endtime") {
      existing.endTime = rawValue?.toString() ?? null;
    } else if (field === "duration") {
      existing.durationMinutes = parseDurationMinutes(rawValue);
    } else if (field === "typedesc") {
      existing.typeDesc = rawValue?.toString() ?? null;
    } else if (field === "description") {
      existing.description = rawValue?.toString() ?? null;
    } else if (field === "disabilityext") {
      existing.disabilityExt = rawValue?.toString() ?? null;
    } else if (field === "effectiveonph") {
      existing.effectiveOnPublicHoliday = normalizeBoolean(rawValue);
    } else if (field === "exemption") {
      existing.exemption = rawValue?.toString() ?? null;
    } else {
      existing.paymentText = rawValue?.toString() ?? null;
    }

    grouped.set(index, existing);
  });

  const windows = [...grouped.values()]
    .map((window) => ({
      index: window.index ?? "1",
      fromDay: window.fromDay ?? null,
      toDay: window.toDay ?? null,
      startTime: window.startTime ?? null,
      endTime: window.endTime ?? null,
      durationMinutes: window.durationMinutes ?? null,
      typeDesc: window.typeDesc ?? null,
      description: window.description ?? null,
      disabilityExt: window.disabilityExt ?? null,
      effectiveOnPublicHoliday: window.effectiveOnPublicHoliday ?? null,
      exemption: window.exemption ?? null,
      paymentText: window.paymentText ?? null,
    }))
    .filter((window) => window.typeDesc || window.description || window.startTime || window.durationMinutes);

  const summary = uniqueStrings(
    windows.flatMap((window) => [window.description, window.typeDesc]),
  ).join(" • ");

  return {
    bayId,
    summary: summary || null,
    bayType: windows[0]?.typeDesc ?? null,
    windows,
  };
}

async function fetchDataset(datasetId: string): Promise<{ records: RawRecord[]; dataProcessed: string | null }> {
  const baseUrl =
    process.env.PARKSMART_MELBOURNE_DATA_BASE_URL ??
    "https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets";
  const allRecords: RawRecord[] = [];
  const limit = 100;
  let offset = 0;
  let dataProcessed: string | null = null;

  while (true) {
    const url = new URL(`${baseUrl}/${datasetId}/records`);
    url.searchParams.set("limit", String(limit));
    url.searchParams.set("offset", String(offset));

    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`${datasetId} responded with ${response.status}`);
    }

    const payload = (await response.json()) as {
      results?: RawRecord[];
      data_processed?: string;
      updated?: string;
      last_processed?: string;
    };
    const page = payload.results ?? [];

    if (!dataProcessed) {
      dataProcessed =
        payload.data_processed ?? payload.updated ?? payload.last_processed ?? null;
    }

    allRecords.push(...page);

    if (page.length < limit) {
      break;
    }

    offset += page.length;

    if (offset > 10000) {
      break;
    }
  }

  return { records: allRecords, dataProcessed };
}

function mergeDatasets(
  sensors: NormalizedSensor[],
  bays: NormalizedBayMetadata[],
  restrictions: NormalizedRestriction[],
): NormalizedParkingBay[] {
  const bayByMarker = new Map(bays.map((bay) => [bay.markerId, bay]));
  const restrictionByBay = new Map(restrictions.map((restriction) => [restriction.bayId, restriction]));
  const merged: Array<NormalizedParkingBay | null> = sensors.map((sensor) => {
      const bayRecord = sensor.markerId ? bayByMarker.get(sensor.markerId) : undefined;
      const restrictionRecord = sensor.bayId ? restrictionByBay.get(sensor.bayId) : undefined;
      const coordinate = sensor.coordinate ?? bayRecord?.coordinate ?? null;

      if (!coordinate) {
        return null;
      }

      return {
        bayId: sensor.bayId ?? sensor.markerId ?? "unknown-bay",
        markerId: sensor.markerId,
        coordinate,
        status: sensor.status,
        lastUpdated: sensor.lastUpdated,
        streetName: bayRecord?.streetName ?? null,
        areaName: bayRecord?.areaName ?? null,
        restrictionSummary: restrictionRecord?.summary ?? null,
        bayType: restrictionRecord?.bayType ?? null,
        windows: restrictionRecord?.windows ?? [],
        sourceMode: "live",
        dataIssues: restrictionRecord ? [] : ["Restriction record missing for this live bay."],
      };
    });

  return merged.filter((bay): bay is NormalizedParkingBay => bay !== null);
}

export async function loadMelbourneParkingBundle(): Promise<DatasetBundle> {
  const ttl = Number.parseInt(process.env.PARKSMART_CACHE_TTL_MS ?? "120000", 10);

  if (cache && cache.expiresAt > Date.now()) {
    return cache.bundle;
  }

  try {
    const [sensorDataset, bayDataset, restrictionDataset] = await Promise.all([
      fetchDataset(DATASET_IDS.sensors),
      fetchDataset(DATASET_IDS.bays),
      fetchDataset(DATASET_IDS.restrictions),
    ]);

    const sensors = sensorDataset.records
      .map((record) => normalizeSensorRecord(record))
      .filter((record): record is NormalizedSensor => record !== null);
    const bays = bayDataset.records
      .map((record) => normalizeBayRecord(record))
      .filter((record): record is NormalizedBayMetadata => record !== null);
    const restrictions = restrictionDataset.records
      .map((record) => normalizeRestrictionRecord(record))
      .filter((record): record is NormalizedRestriction => record !== null);
    const merged = mergeDatasets(sensors, bays, restrictions);

    if (!merged.length) {
      throw new Error("City of Melbourne datasets returned no usable live parking bays.");
    }

    const bundle: DatasetBundle = {
      bays: merged,
      mode: "live",
      warnings: [],
      timestamps: {
        sensors: sensorDataset.dataProcessed,
        bays: bayDataset.dataProcessed,
        restrictions: restrictionDataset.dataProcessed,
      },
    };

    cache = {
      expiresAt: Date.now() + ttl,
      bundle,
    };

    return bundle;
  } catch (error) {
    const fallback = getMockDatasetBundle();
    const message =
      error instanceof Error ? error.message : "Unknown live dataset error";

    return {
      ...fallback,
      warnings: [...fallback.warnings, `Live Melbourne data fallback: ${message}`],
    };
  }
}
