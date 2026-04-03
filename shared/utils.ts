import {
  DEFAULT_STALE_MINUTES,
  DRIVING_DISTANCE_BUFFER_METERS,
  DRIVING_DISTANCE_MULTIPLIER,
  WALKING_DISTANCE_MULTIPLIER,
} from "./constants";

export interface ZonedDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dayIndex: number;
  weekdayShort: string;
}

const weekdayMap: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function normalizeRange(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return 1;
  }

  if (max <= min) {
    return 0.5;
  }

  return clamp((value - min) / (max - min), 0, 1);
}

export function coerceNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const numeric = Number.parseFloat(value);

    if (Number.isFinite(numeric)) {
      return numeric;
    }
  }

  return null;
}

export function haversineDistanceMeters(
  first: { latitude: number; longitude: number },
  second: { latitude: number; longitude: number },
): number {
  const earthRadius = 6371e3;
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const deltaLatitude = toRadians(second.latitude - first.latitude);
  const deltaLongitude = toRadians(second.longitude - first.longitude);
  const firstLatitude = toRadians(first.latitude);
  const secondLatitude = toRadians(second.latitude);

  const a =
    Math.sin(deltaLatitude / 2) * Math.sin(deltaLatitude / 2) +
    Math.cos(firstLatitude) *
      Math.cos(secondLatitude) *
      Math.sin(deltaLongitude / 2) *
      Math.sin(deltaLongitude / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadius * c;
}

export function estimateWalkingDistanceMeters(directDistanceMeters: number): number {
  return Math.round(directDistanceMeters * WALKING_DISTANCE_MULTIPLIER);
}

export function estimateDrivingDistanceMeters(directDistanceMeters: number): number {
  return Math.round(
    directDistanceMeters * DRIVING_DISTANCE_MULTIPLIER + DRIVING_DISTANCE_BUFFER_METERS,
  );
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

export function formatDistance(distanceMeters: number): string {
  if (distanceMeters < 1000) {
    return `${Math.round(distanceMeters)} m`;
  }

  return `${roundTo(distanceMeters / 1000, 1)} km`;
}

export function formatHoursLabel(hours: number): string {
  if (hours === 1) {
    return "1 hour";
  }

  if (hours === 8) {
    return "All day (8h)";
  }

  return `${roundTo(hours, 1)} hours`;
}

export function formatRelativeUpdated(
  timestamp: string | null,
  now = new Date(),
): string {
  if (!timestamp) {
    return "Timestamp unavailable";
  }

  const parsed = new Date(timestamp);

  if (Number.isNaN(parsed.getTime())) {
    return "Timestamp unavailable";
  }

  const differenceMinutes = Math.round((now.getTime() - parsed.getTime()) / 60000);

  if (differenceMinutes <= 1) {
    return "Updated just now";
  }

  if (differenceMinutes < 60) {
    return `Updated ${differenceMinutes} min ago`;
  }

  const differenceHours = Math.round(differenceMinutes / 60);

  if (differenceHours < 24) {
    return `Updated ${differenceHours}h ago`;
  }

  const differenceDays = Math.round(differenceHours / 24);
  return `Updated ${differenceDays}d ago`;
}

export function formatTimestamp(timestamp: string | null): string {
  if (!timestamp) {
    return "Unavailable";
  }

  const parsed = new Date(timestamp);

  if (Number.isNaN(parsed.getTime())) {
    return "Unavailable";
  }

  return parsed.toLocaleString("en-AU", {
    hour: "numeric",
    minute: "2-digit",
    day: "numeric",
    month: "short",
  });
}

export function uniqueStrings(values: Array<string | null | undefined>): string[] {
  const output = new Set<string>();

  values.forEach((value) => {
    const normalized = value?.trim();

    if (normalized) {
      output.add(normalized);
    }
  });

  return [...output];
}

export function parseClockToMinutes(value: string | null | undefined): number | null {
  if (!value) {
    return null;
  }

  const normalized = value.trim().toLowerCase();
  const twentyFourHourMatch = normalized.match(/^(\d{1,2}):(\d{2})$/);

  if (twentyFourHourMatch) {
    const hours = Number.parseInt(twentyFourHourMatch[1], 10);
    const minutes = Number.parseInt(twentyFourHourMatch[2], 10);

    if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
      return hours * 60 + minutes;
    }
  }

  const twelveHourMatch = normalized.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/);

  if (twelveHourMatch) {
    const rawHours = Number.parseInt(twelveHourMatch[1], 10);
    const minutes = Number.parseInt(twelveHourMatch[2] ?? "0", 10);
    const modifier = twelveHourMatch[3];
    let hours = rawHours % 12;

    if (modifier === "pm") {
      hours += 12;
    }

    return hours * 60 + minutes;
  }

  return null;
}

export function dayRangeContains(
  dayIndex: number,
  fromDay: number | null,
  toDay: number | null,
): boolean {
  if (fromDay === null || toDay === null) {
    return false;
  }

  if (fromDay <= toDay) {
    return dayIndex >= fromDay && dayIndex <= toDay;
  }

  return dayIndex >= fromDay || dayIndex <= toDay;
}

export function getZonedDateParts(
  date: Date,
  timeZone: string,
): ZonedDateParts {
  const formatter = new Intl.DateTimeFormat("en-AU", {
    timeZone,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(date);
  const values = new Map(parts.map((part) => [part.type, part.value]));
  const weekdayShort = values.get("weekday") ?? "Mon";

  return {
    year: Number.parseInt(values.get("year") ?? "1970", 10),
    month: Number.parseInt(values.get("month") ?? "1", 10),
    day: Number.parseInt(values.get("day") ?? "1", 10),
    hour: Number.parseInt(values.get("hour") ?? "0", 10),
    minute: Number.parseInt(values.get("minute") ?? "0", 10),
    second: Number.parseInt(values.get("second") ?? "0", 10),
    weekdayShort,
    dayIndex: weekdayMap[weekdayShort] ?? 1,
  };
}

export function getTimeZoneOffsetMs(date: Date, timeZone: string): number {
  const zoned = getZonedDateParts(date, timeZone);
  const asUtc = Date.UTC(
    zoned.year,
    zoned.month - 1,
    zoned.day,
    zoned.hour,
    zoned.minute,
    zoned.second,
  );

  return asUtc - date.getTime();
}

export function makeDateInTimeZone(
  dateParts: {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second?: number;
  },
  timeZone: string,
): Date {
  const utcGuess = Date.UTC(
    dateParts.year,
    dateParts.month - 1,
    dateParts.day,
    dateParts.hour,
    dateParts.minute,
    dateParts.second ?? 0,
  );
  const offset = getTimeZoneOffsetMs(new Date(utcGuess), timeZone);

  return new Date(utcGuess - offset);
}

export function minutesBetween(start: Date, end: Date): number {
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));
}

export function isIsoTimestampStale(
  timestamp: string | null | undefined,
  now = new Date(),
  staleMinutes = DEFAULT_STALE_MINUTES,
): boolean {
  if (!timestamp) {
    return true;
  }

  const parsed = new Date(timestamp);

  if (Number.isNaN(parsed.getTime())) {
    return true;
  }

  return now.getTime() - parsed.getTime() > staleMinutes * 60000;
}
