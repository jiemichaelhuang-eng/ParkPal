export type SourceMode = "live" | "mock";
export type ParkingStatus = "available" | "occupied" | "unknown";
export type SortPreset = "closest" | "best-value" | "cheapest";

export interface Coordinate {
  latitude: number;
  longitude: number;
}

export interface DestinationSuggestion extends Coordinate {
  id: string;
  label: string;
  address: string;
}

export interface SearchFilters {
  destination: DestinationSuggestion;
  durationHours: number;
  preferenceWeight: number;
  maxBudget?: number | null;
  maxWalkingDistanceMeters?: number | null;
  sortPreset?: SortPreset;
}

export interface RestrictionWindow {
  index: string;
  fromDay: number | null;
  toDay: number | null;
  startTime: string | null;
  endTime: string | null;
  durationMinutes: number | null;
  typeDesc: string | null;
  description: string | null;
  disabilityExt: string | null;
  effectiveOnPublicHoliday: boolean | null;
  exemption: string | null;
  paymentText: string | null;
}

export interface NormalizedParkingBay {
  bayId: string;
  markerId: string | null;
  coordinate: Coordinate;
  status: ParkingStatus;
  lastUpdated: string | null;
  streetName: string | null;
  areaName: string | null;
  restrictionSummary: string | null;
  bayType: string | null;
  windows: RestrictionWindow[];
  sourceMode: SourceMode;
  dataIssues: string[];
}

export interface PriceEstimate {
  status: "available" | "unavailable";
  total?: number;
  currency: "AUD";
  displayText: string;
  reason?: string;
}

export interface LegalAssessment {
  isAllowed: boolean;
  isSuitableForGeneralParking: boolean;
  reason: string;
  activeRestrictionSummary: string;
  maximumPermittedMinutes: number | null;
  stayFitsWithinActiveWindow: boolean;
  warnings: string[];
}

export interface ParkingRecommendation {
  id: string;
  bayId: string;
  title: string;
  subtitle: string;
  coordinate: Coordinate;
  destinationDistanceMeters: number;
  estimatedWalkingDistanceMeters: number;
  estimatedDrivingDistanceMeters: number;
  priceEstimate: PriceEstimate;
  restrictionSummary: string;
  legality: LegalAssessment;
  liveAvailabilityStatus: ParkingStatus;
  lastUpdated: string | null;
  stale: boolean;
  rankingScore: number;
  bayType: string | null;
  source: SourceMode;
  warnings: string[];
}

export interface DatasetTimestamps {
  sensors: string | null;
  bays: string | null;
  restrictions: string | null;
}

export interface RecommendationResponse {
  destination: DestinationSuggestion;
  generatedAt: string;
  source: {
    mode: SourceMode;
    staleLiveData: boolean;
    staleThresholdMinutes: number;
    datasetTimestamps: DatasetTimestamps;
  };
  warnings: string[];
  recommendations: ParkingRecommendation[];
  totalCandidates: number;
  eligibleCandidates: number;
}

export interface RecommendationEngineInput {
  parkingBays: NormalizedParkingBay[];
  filters: SearchFilters;
  now?: Date;
  staleThresholdMinutes?: number;
  sourceMode?: SourceMode;
  datasetTimestamps?: Partial<DatasetTimestamps>;
  baseWarnings?: string[];
}

export interface DatasetBundle {
  bays: NormalizedParkingBay[];
  mode: SourceMode;
  warnings: string[];
  timestamps: DatasetTimestamps;
}
