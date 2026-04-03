import { MELBOURNE_TIME_ZONE } from "./constants";
import { NormalizedParkingBay, PriceEstimate } from "./types";
import { buildRestrictionOccurrences } from "./restrictions";
import { formatCurrency } from "./utils";

interface ExplicitRate {
  amount: number;
  unit: "hour" | "half-hour" | "day" | "flat";
}

function parseExplicitRate(value: string | null | undefined): ExplicitRate | null {
  if (!value) {
    return null;
  }

  const normalized = value.toLowerCase();
  const amountMatch = normalized.match(/\$(\d+(?:\.\d{1,2})?)/);

  if (!amountMatch) {
    return null;
  }

  const amount = Number.parseFloat(amountMatch[1]);

  if (!Number.isFinite(amount)) {
    return null;
  }

  if (/(all day|per day|\/day|daily)/.test(normalized)) {
    return { amount, unit: "day" };
  }

  if (/(flat|entry)/.test(normalized)) {
    return { amount, unit: "flat" };
  }

  if (/(half.?hour|30\s*min|30\s*minute)/.test(normalized)) {
    return { amount, unit: "half-hour" };
  }

  if (/(hour|hr|\/h|\/hr)/.test(normalized)) {
    return { amount, unit: "hour" };
  }

  return null;
}

export function estimatePriceForStay(
  bay: NormalizedParkingBay,
  requestedDurationMinutes: number,
  now = new Date(),
  timeZone = MELBOURNE_TIME_ZONE,
): PriceEstimate {
  const activeOccurrence = buildRestrictionOccurrences(bay.windows, now, timeZone).find(
    (occurrence) => now.getTime() >= occurrence.start.getTime() && now.getTime() < occurrence.end.getTime(),
  );

  const candidateTexts = [
    activeOccurrence?.window.paymentText ?? null,
    activeOccurrence?.window.description ?? null,
    activeOccurrence?.window.typeDesc ?? null,
    bay.restrictionSummary,
  ];

  for (const candidate of candidateTexts) {
    const rate = parseExplicitRate(candidate);

    if (!rate) {
      continue;
    }

    let total = rate.amount;

    if (rate.unit === "hour") {
      total = rate.amount * (requestedDurationMinutes / 60);
    } else if (rate.unit === "half-hour") {
      total = rate.amount * (requestedDurationMinutes / 30);
    } else if (rate.unit === "day" || rate.unit === "flat") {
      total = rate.amount;
    }

    const rounded = Math.round(total * 100) / 100;

    return {
      status: "available",
      total: rounded,
      currency: "AUD",
      displayText: formatCurrency(rounded),
    };
  }

  return {
    status: "unavailable",
    currency: "AUD",
    displayText: "Price estimate unavailable",
    reason: "Pricing data was not explicit in the joined open datasets.",
  };
}
