import "dotenv/config";

import cors from "cors";
import express from "express";

import { geocodeDestinationQuery } from "./services/geocoding";
import { loadMelbourneParkingBundle } from "./services/melbourneOpenData";
import { generateRecommendations } from "../shared/recommendation-engine";
import { DEFAULT_STALE_MINUTES } from "../shared/constants";
import { SearchFilters } from "../shared/types";

const app = express();
const port = Number.parseInt(process.env.PARKSMART_PORT ?? "4000", 10);

app.use(cors());
app.use(express.json());

app.get("/health", (_request, response) => {
  response.json({
    status: "ok",
    service: "parksmart-melbourne-api",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/geocode", async (request, response) => {
  const query = `${request.query.query ?? ""}`.trim();

  if (!query) {
    response.status(400).json({ error: "query is required" });
    return;
  }

  const results = await geocodeDestinationQuery(query);
  response.json({ results });
});

app.post("/api/recommendations", async (request, response) => {
  const payload = request.body as Partial<SearchFilters>;

  if (!payload?.destination || typeof payload.destination.latitude !== "number" || typeof payload.destination.longitude !== "number") {
    response.status(400).json({ error: "A geocoded destination is required." });
    return;
  }

  const filters: SearchFilters = {
    destination: payload.destination,
    durationHours: typeof payload.durationHours === "number" ? payload.durationHours : 2,
    preferenceWeight:
      typeof payload.preferenceWeight === "number" ? payload.preferenceWeight : 0.5,
    maxBudget:
      typeof payload.maxBudget === "number" ? payload.maxBudget : null,
    maxWalkingDistanceMeters:
      typeof payload.maxWalkingDistanceMeters === "number"
        ? payload.maxWalkingDistanceMeters
        : null,
    sortPreset: payload.sortPreset,
  };

  try {
    const bundle = await loadMelbourneParkingBundle();
    const results = generateRecommendations({
      parkingBays: bundle.bays,
      filters,
      sourceMode: bundle.mode,
      datasetTimestamps: bundle.timestamps,
      staleThresholdMinutes: Number.parseInt(
        process.env.PARKSMART_STALE_MINUTES ?? String(DEFAULT_STALE_MINUTES),
        10,
      ),
      baseWarnings: bundle.warnings,
    });

    response.json(results);
  } catch (error) {
    response.status(500).json({
      error: error instanceof Error ? error.message : "Recommendation engine failed",
    });
  }
});

app.listen(port, () => {
  console.log(`ParkSmart Melbourne API listening on http://localhost:${port}`);
});
