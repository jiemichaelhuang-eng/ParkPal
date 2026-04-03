import {
  ALL_DAY_DURATION_HOURS,
  DEFAULT_STALE_MINUTES,
} from "./constants";
import { generateRecommendations } from "./recommendation-engine";
import {
  DatasetBundle,
  DestinationSuggestion,
  NormalizedParkingBay,
  RecommendationResponse,
  SearchFilters,
  RestrictionWindow,
} from "./types";

const mockDestinations: DestinationSuggestion[] = [
  {
    id: "flinders-street-station",
    label: "Flinders Street Station",
    address: "Flinders St, Melbourne VIC 3000",
    latitude: -37.8183,
    longitude: 144.9671,
  },
  {
    id: "queen-victoria-market",
    label: "Queen Victoria Market",
    address: "Queen St, Melbourne VIC 3000",
    latitude: -37.8076,
    longitude: 144.9568,
  },
  {
    id: "federation-square",
    label: "Federation Square",
    address: "Swanston St & Flinders St, Melbourne VIC 3000",
    latitude: -37.81798,
    longitude: 144.96905,
  },
  {
    id: "melbourne-central",
    label: "Melbourne Central",
    address: "211 La Trobe St, Melbourne VIC 3000",
    latitude: -37.8103,
    longitude: 144.9624,
  },
  {
    id: "marvel-stadium",
    label: "Marvel Stadium",
    address: "740 Bourke St, Docklands VIC 3008",
    latitude: -37.8166,
    longitude: 144.9475,
  },
];

function createMeterWindow(
  durationHours: number,
  paymentText: string | null,
  typeDesc = `${durationHours}P Meter`,
): RestrictionWindow {
  return {
    index: "1",
    fromDay: 0,
    toDay: 6,
    startTime: "00:00",
    endTime: "23:59",
    durationMinutes: durationHours * 60,
    typeDesc,
    description: typeDesc,
    disabilityExt: null,
    effectiveOnPublicHoliday: true,
    exemption: null,
    paymentText,
  };
}

function createSpecialUseWindow(typeDesc: string): RestrictionWindow {
  return {
    index: "1",
    fromDay: 0,
    toDay: 6,
    startTime: "00:00",
    endTime: "23:59",
    durationMinutes: null,
    typeDesc,
    description: typeDesc,
    disabilityExt: null,
    effectiveOnPublicHoliday: true,
    exemption: null,
    paymentText: null,
  };
}

function timestampMinutesAgo(minutesAgo: number): string {
  return new Date(Date.now() - minutesAgo * 60000).toISOString();
}

export function getMockDestinations(): DestinationSuggestion[] {
  return mockDestinations;
}

export function searchMockDestinations(query: string): DestinationSuggestion[] {
  const normalized = query.trim().toLowerCase();

  if (!normalized) {
    return [];
  }

  return mockDestinations.filter((destination) =>
    `${destination.label} ${destination.address}`.toLowerCase().includes(normalized),
  );
}

export function getMockDatasetBundle(): DatasetBundle {
  const bays: NormalizedParkingBay[] = [
    {
      bayId: "BAY-101",
      markerId: "M-101",
      coordinate: { latitude: -37.8172, longitude: 144.9684 },
      status: "available",
      lastUpdated: timestampMinutesAgo(2),
      streetName: "Flinders Lane",
      areaName: "CBD South",
      restrictionSummary: "2P meter parking",
      bayType: "2P Meter",
      windows: [createMeterWindow(2, "$4.20/hour")],
      sourceMode: "mock",
      dataIssues: [],
    },
    {
      bayId: "BAY-102",
      markerId: "M-102",
      coordinate: { latitude: -37.8163, longitude: 144.9617 },
      status: "available",
      lastUpdated: timestampMinutesAgo(4),
      streetName: "Collins Street",
      areaName: "CBD West",
      restrictionSummary: "4P ticket parking",
      bayType: "4P Ticket",
      windows: [createMeterWindow(4, "$3.40/hour", "4P Ticket")],
      sourceMode: "mock",
      dataIssues: [],
    },
    {
      bayId: "BAY-103",
      markerId: "M-103",
      coordinate: { latitude: -37.8099, longitude: 144.9723 },
      status: "available",
      lastUpdated: timestampMinutesAgo(3),
      streetName: "Exhibition Street",
      areaName: "CBD East",
      restrictionSummary: "1P meter parking",
      bayType: "1P Meter",
      windows: [createMeterWindow(1, "$5.10/hour")],
      sourceMode: "mock",
      dataIssues: [],
    },
    {
      bayId: "BAY-104",
      markerId: "M-104",
      coordinate: { latitude: -37.8139, longitude: 144.9582 },
      status: "available",
      lastUpdated: timestampMinutesAgo(7),
      streetName: "Queen Street",
      areaName: "CBD West",
      restrictionSummary: "4P ticket parking",
      bayType: "4P Ticket",
      windows: [createMeterWindow(4, null, "4P Ticket")],
      sourceMode: "mock",
      dataIssues: [],
    },
    {
      bayId: "BAY-105",
      markerId: "M-105",
      coordinate: { latitude: -37.811, longitude: 144.9632 },
      status: "occupied",
      lastUpdated: timestampMinutesAgo(1),
      streetName: "Swanston Street",
      areaName: "City Loop",
      restrictionSummary: "2P meter parking",
      bayType: "2P Meter",
      windows: [createMeterWindow(2, "$4.80/hour")],
      sourceMode: "mock",
      dataIssues: [],
    },
    {
      bayId: "BAY-106",
      markerId: "M-106",
      coordinate: { latitude: -37.8108, longitude: 144.9671 },
      status: "available",
      lastUpdated: timestampMinutesAgo(5),
      streetName: "La Trobe Street",
      areaName: "CBD North",
      restrictionSummary: "Disabled only",
      bayType: "Disabled Only",
      windows: [createSpecialUseWindow("Disabled Only")],
      sourceMode: "mock",
      dataIssues: [],
    },
    {
      bayId: "BAY-107",
      markerId: "M-107",
      coordinate: { latitude: -37.8173, longitude: 144.9552 },
      status: "available",
      lastUpdated: timestampMinutesAgo(6),
      streetName: "Market Street",
      areaName: "CBD West",
      restrictionSummary: "Unrestricted parking",
      bayType: "Unrestricted",
      windows: [],
      sourceMode: "mock",
      dataIssues: [],
    },
    {
      bayId: "BAY-108",
      markerId: "M-108",
      coordinate: { latitude: -37.8146, longitude: 144.9471 },
      status: "available",
      lastUpdated: timestampMinutesAgo(9),
      streetName: "Docklands Drive",
      areaName: "Docklands",
      restrictionSummary: "All day ticket parking",
      bayType: "All Day Ticket",
      windows: [createMeterWindow(ALL_DAY_DURATION_HOURS, "$18 all day", "All Day Ticket")],
      sourceMode: "mock",
      dataIssues: [],
    },
    {
      bayId: "BAY-109",
      markerId: "M-109",
      coordinate: { latitude: -37.8131, longitude: 144.9694 },
      status: "available",
      lastUpdated: timestampMinutesAgo(2),
      streetName: "Bourke Street",
      areaName: "Parliament",
      restrictionSummary: "Loading zone",
      bayType: "Loading Zone",
      windows: [createSpecialUseWindow("Loading Zone")],
      sourceMode: "mock",
      dataIssues: [],
    },
    {
      bayId: "BAY-110",
      markerId: "M-110",
      coordinate: { latitude: -37.8125, longitude: 144.9737 },
      status: "available",
      lastUpdated: timestampMinutesAgo(DEFAULT_STALE_MINUTES + 18),
      streetName: "Spring Street",
      areaName: "Treasury",
      restrictionSummary: "2P meter parking",
      bayType: "2P Meter",
      windows: [createMeterWindow(2, "$4.60/hour")],
      sourceMode: "mock",
      dataIssues: ["Sensor timestamp is older than the preferred freshness threshold."],
    },
    {
      bayId: "BAY-111",
      markerId: "M-111",
      coordinate: { latitude: -37.8119, longitude: 144.9668 },
      status: "available",
      lastUpdated: timestampMinutesAgo(3),
      streetName: "Russell Street",
      areaName: "CBD East",
      restrictionSummary: "4P meter parking",
      bayType: "4P Meter",
      windows: [createMeterWindow(4, "$3.20/hour", "4P Meter")],
      sourceMode: "mock",
      dataIssues: [],
    },
    {
      bayId: "BAY-112",
      markerId: "M-112",
      coordinate: { latitude: -37.8156, longitude: 144.9526 },
      status: "available",
      lastUpdated: timestampMinutesAgo(4),
      streetName: "Spencer Street",
      areaName: "Docklands Edge",
      restrictionSummary: "Permit zone",
      bayType: "Permit Zone",
      windows: [createSpecialUseWindow("Permit Zone")],
      sourceMode: "mock",
      dataIssues: [],
    },
  ];

  return {
    bays,
    mode: "mock",
    warnings: ["Live services unavailable, so the app is using bundled sample bays."],
    timestamps: {
      sensors: timestampMinutesAgo(5),
      bays: timestampMinutesAgo(20),
      restrictions: timestampMinutesAgo(30),
    },
  };
}

export function buildMockRecommendationResponse(
  filters: SearchFilters,
): RecommendationResponse {
  const bundle = getMockDatasetBundle();

  return generateRecommendations({
    parkingBays: bundle.bays,
    filters,
    sourceMode: bundle.mode,
    datasetTimestamps: bundle.timestamps,
    baseWarnings: bundle.warnings,
  });
}
