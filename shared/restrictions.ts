import { MELBOURNE_TIME_ZONE, ONE_DAY_MS } from "./constants";
import { LegalAssessment, NormalizedParkingBay, RestrictionWindow } from "./types";
import {
  dayRangeContains,
  makeDateInTimeZone,
  minutesBetween,
  parseClockToMinutes,
  uniqueStrings,
  getZonedDateParts,
} from "./utils";

interface RestrictionOccurrence {
  window: RestrictionWindow;
  start: Date;
  end: Date;
}

const specialUseKeywords = [
  "disabled",
  "permit",
  "resident",
  "loading",
  "taxi",
  "bus",
  "authorised",
  "authority",
  "motorbike",
  "motor cycle",
  "electric vehicle",
  "car share",
  "works zone",
];

const noParkingKeywords = ["no parking", "clearway", "no standing", "no stopping"];

function hoursTokenToMinutes(rawValue: string): number | null {
  const trimmed = rawValue.trim();

  if (trimmed.includes("/")) {
    const [numerator, denominator] = trimmed.split("/");
    const fraction = Number.parseFloat(numerator) / Number.parseFloat(denominator);

    if (Number.isFinite(fraction)) {
      return Math.round(fraction * 60);
    }

    return null;
  }

  const hours = Number.parseFloat(trimmed);

  if (!Number.isFinite(hours)) {
    return null;
  }

  return Math.round(hours * 60);
}

export function parseDurationMinutes(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    if (value <= 24) {
      return Math.round(value * 60);
    }

    return Math.round(value);
  }

  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim().toLowerCase();

  if (!normalized) {
    return null;
  }

  const parkingCodeMatch = normalized.match(/(\d+(?:\s*\/\s*\d+)?(?:\.\d+)?)\s*p/);

  if (parkingCodeMatch) {
    return hoursTokenToMinutes(parkingCodeMatch[1]);
  }

  const minuteMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:min|mins|minute|minutes)/);

  if (minuteMatch) {
    return Math.round(Number.parseFloat(minuteMatch[1]));
  }

  const hourMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:hr|hrs|hour|hours)/);

  if (hourMatch) {
    return Math.round(Number.parseFloat(hourMatch[1]) * 60);
  }

  const numeric = Number.parseFloat(normalized);

  if (Number.isFinite(numeric)) {
    if (numeric <= 24) {
      return Math.round(numeric * 60);
    }

    return Math.round(numeric);
  }

  return null;
}

function buildRestrictionText(window: RestrictionWindow, fallback?: string | null): string {
  return uniqueStrings([
    window.typeDesc,
    window.description,
    window.exemption,
    fallback,
  ]).join(" ");
}

function isSpecialUse(text: string): boolean {
  return specialUseKeywords.some((keyword) => text.includes(keyword));
}

function isNoParking(text: string): boolean {
  return noParkingKeywords.some((keyword) => text.includes(keyword));
}

export function summarizeRestrictionWindow(window: RestrictionWindow): string {
  const description = uniqueStrings([
    window.typeDesc,
    window.description,
    window.durationMinutes ? `${Math.round(window.durationMinutes / 60)}h max` : null,
  ]).join(" • ");

  return description || "Restriction details available";
}

export function buildRestrictionOccurrences(
  windows: RestrictionWindow[],
  now = new Date(),
  timeZone = MELBOURNE_TIME_ZONE,
): RestrictionOccurrence[] {
  const occurrences: RestrictionOccurrence[] = [];

  for (let dayOffset = -1; dayOffset <= 2; dayOffset += 1) {
    const seedDate = new Date(now.getTime() + dayOffset * ONE_DAY_MS);
    const zoned = getZonedDateParts(seedDate, timeZone);

    windows.forEach((window) => {
      const startMinutes = parseClockToMinutes(window.startTime);
      const endMinutes = parseClockToMinutes(window.endTime);

      if (
        startMinutes === null ||
        endMinutes === null ||
        !dayRangeContains(zoned.dayIndex, window.fromDay, window.toDay)
      ) {
        return;
      }

      const start = makeDateInTimeZone(
        {
          year: zoned.year,
          month: zoned.month,
          day: zoned.day,
          hour: Math.floor(startMinutes / 60),
          minute: startMinutes % 60,
        },
        timeZone,
      );
      let end = makeDateInTimeZone(
        {
          year: zoned.year,
          month: zoned.month,
          day: zoned.day,
          hour: Math.floor(endMinutes / 60),
          minute: endMinutes % 60,
        },
        timeZone,
      );

      if (endMinutes <= startMinutes) {
        end = new Date(end.getTime() + ONE_DAY_MS);
      }

      occurrences.push({ window, start, end });
    });
  }

  return occurrences.sort((first, second) => first.start.getTime() - second.start.getTime());
}

export function evaluateStayLegality(
  bay: NormalizedParkingBay,
  requestedDurationMinutes: number,
  now = new Date(),
  timeZone = MELBOURNE_TIME_ZONE,
): LegalAssessment {
  const intervalEnd = new Date(now.getTime() + requestedDurationMinutes * 60000);
  const occurrences = buildRestrictionOccurrences(bay.windows, now, timeZone);
  const activeOccurrence = occurrences.find(
    (occurrence) => now.getTime() >= occurrence.start.getTime() && now.getTime() < occurrence.end.getTime(),
  );
  const nextOccurrence = occurrences.find((occurrence) => occurrence.start.getTime() > now.getTime());
  const fallbackText = uniqueStrings([bay.bayType, bay.restrictionSummary]).join(" ").toLowerCase();

  if (!bay.windows.length && !bay.restrictionSummary) {
    return {
      isAllowed: false,
      isSuitableForGeneralParking: false,
      reason: "Restriction data unavailable.",
      activeRestrictionSummary: "Restriction data unavailable",
      maximumPermittedMinutes: null,
      stayFitsWithinActiveWindow: false,
      warnings: ["Live restriction details could not be joined for this bay."],
    };
  }

  if (activeOccurrence) {
    const activeText = buildRestrictionText(
      activeOccurrence.window,
      bay.restrictionSummary,
    ).toLowerCase();

    if (isNoParking(activeText)) {
      return {
        isAllowed: false,
        isSuitableForGeneralParking: false,
        reason: "The active restriction does not allow public parking right now.",
        activeRestrictionSummary: summarizeRestrictionWindow(activeOccurrence.window),
        maximumPermittedMinutes: 0,
        stayFitsWithinActiveWindow: false,
        warnings: [],
      };
    }

    if (isSpecialUse(activeText)) {
      return {
        isAllowed: false,
        isSuitableForGeneralParking: false,
        reason: "This bay is reserved for a special-use parking class.",
        activeRestrictionSummary: summarizeRestrictionWindow(activeOccurrence.window),
        maximumPermittedMinutes: activeOccurrence.window.durationMinutes,
        stayFitsWithinActiveWindow: false,
        warnings: [],
      };
    }

    if (
      activeOccurrence.window.durationMinutes !== null &&
      requestedDurationMinutes > activeOccurrence.window.durationMinutes
    ) {
      return {
        isAllowed: false,
        isSuitableForGeneralParking: true,
        reason: "The selected stay is longer than the active maximum duration.",
        activeRestrictionSummary: summarizeRestrictionWindow(activeOccurrence.window),
        maximumPermittedMinutes: activeOccurrence.window.durationMinutes,
        stayFitsWithinActiveWindow: false,
        warnings: [],
      };
    }

    if (intervalEnd.getTime() > activeOccurrence.end.getTime()) {
      return {
        isAllowed: false,
        isSuitableForGeneralParking: true,
        reason: "Restriction conditions change before the selected stay ends.",
        activeRestrictionSummary: summarizeRestrictionWindow(activeOccurrence.window),
        maximumPermittedMinutes: minutesBetween(now, activeOccurrence.end),
        stayFitsWithinActiveWindow: false,
        warnings: ["This MVP excludes bays when the stay crosses into another restriction window."],
      };
    }

    return {
      isAllowed: true,
      isSuitableForGeneralParking: true,
      reason: "The selected stay fits the active restriction window.",
      activeRestrictionSummary: summarizeRestrictionWindow(activeOccurrence.window),
      maximumPermittedMinutes:
        activeOccurrence.window.durationMinutes ?? minutesBetween(now, activeOccurrence.end),
      stayFitsWithinActiveWindow: true,
      warnings: [],
    };
  }

  if (isNoParking(fallbackText) || isSpecialUse(fallbackText)) {
    return {
      isAllowed: false,
      isSuitableForGeneralParking: false,
      reason: "The bay type is not suitable for general public parking.",
      activeRestrictionSummary: bay.restrictionSummary ?? "Bay type unavailable",
      maximumPermittedMinutes: null,
      stayFitsWithinActiveWindow: false,
      warnings: [],
    };
  }

  if (nextOccurrence && intervalEnd.getTime() > nextOccurrence.start.getTime()) {
    return {
      isAllowed: false,
      isSuitableForGeneralParking: true,
      reason: "Restriction conditions change before the selected stay ends.",
      activeRestrictionSummary: "Unrestricted right now",
      maximumPermittedMinutes: minutesBetween(now, nextOccurrence.start),
      stayFitsWithinActiveWindow: false,
      warnings: ["This MVP treats future restriction changes conservatively to avoid illegal recommendations."],
    };
  }

  return {
    isAllowed: true,
    isSuitableForGeneralParking: true,
    reason: "The bay appears unrestricted for the selected stay.",
    activeRestrictionSummary: bay.restrictionSummary ?? "Unrestricted right now",
    maximumPermittedMinutes: nextOccurrence ? minutesBetween(now, nextOccurrence.start) : null,
    stayFitsWithinActiveWindow: true,
    warnings: bay.windows.length ? [] : ["No active restriction window is currently in force."],
  };
}
