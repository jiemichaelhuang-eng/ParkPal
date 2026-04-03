# ParkSmart Melbourne

ParkSmart Melbourne is a React Native + Expo MVP that recommends nearby on-street parking bays in Melbourne by combining live occupancy, restriction checks, distance estimates, and conservative pricing logic.

## What this MVP includes

- Destination search with autocomplete-style suggestions
- Parking duration selection for 1h, 2h, 4h, all day, or a custom hour value
- Distance-vs-price ranking slider with `Cheapest`, `Best value`, and `Closest` presets
- Top 5 recommendation list with:
  - estimated walking and driving distance
  - estimated price for the selected stay
  - restriction summary
  - legality result for the selected stay
  - live availability status
  - last updated timestamp
- Native map screen with destination and recommended bays
- Spot detail screen with quick handoff to Apple Maps / Google Maps
- Lightweight backend for City of Melbourne dataset fetching, joining, and caching
- Mock data fallback so the app still runs locally when live services are unavailable

## Stack

- Frontend: Expo React Native + TypeScript
- Backend: Express + TypeScript
- Mapping: `react-native-maps`
- Geocoding: Google Places Autocomplete (when configured) with Nominatim fallback
- Shared logic: TypeScript utilities in [`/Users/michaelhuang/Documents/ParkingAssist/shared`](/Users/michaelhuang/Documents/ParkingAssist/shared)

## Project structure

- [`/Users/michaelhuang/Documents/ParkingAssist/App.tsx`](/Users/michaelhuang/Documents/ParkingAssist/App.tsx): top-level mobile app flow
- [`/Users/michaelhuang/Documents/ParkingAssist/src/screens`](/Users/michaelhuang/Documents/ParkingAssist/src/screens): Home, Results, Map, and Spot Detail screens
- [`/Users/michaelhuang/Documents/ParkingAssist/src/components`](/Users/michaelhuang/Documents/ParkingAssist/src/components): reusable mobile UI pieces
- [`/Users/michaelhuang/Documents/ParkingAssist/shared/recommendation-engine.ts`](/Users/michaelhuang/Documents/ParkingAssist/shared/recommendation-engine.ts): ranking pipeline
- [`/Users/michaelhuang/Documents/ParkingAssist/shared/restrictions.ts`](/Users/michaelhuang/Documents/ParkingAssist/shared/restrictions.ts): legality and special-use filtering
- [`/Users/michaelhuang/Documents/ParkingAssist/shared/pricing.ts`](/Users/michaelhuang/Documents/ParkingAssist/shared/pricing.ts): explicit-only pricing estimation
- [`/Users/michaelhuang/Documents/ParkingAssist/backend/server.ts`](/Users/michaelhuang/Documents/ParkingAssist/backend/server.ts): backend API
- [`/Users/michaelhuang/Documents/ParkingAssist/backend/services/melbourneOpenData.ts`](/Users/michaelhuang/Documents/ParkingAssist/backend/services/melbourneOpenData.ts): City of Melbourne dataset fetching and joins

## Setup

1. Copy the sample env file:

```bash
cp .env.example .env
```

2. Install dependencies. If your global npm cache has the same permissions issue that occurred during scaffolding, use a project-local cache:

```bash
npm install --cache .npm-cache
```

3. Start the backend:

```bash
npm run api
```

If you specifically want file-watch mode during backend development, use:

```bash
npm run api:watch
```

4. Start the Expo app in another terminal:

```bash
npm start
```

5. To force mock mode while developing only the frontend, keep:

```bash
EXPO_PUBLIC_USE_MOCK_DATA=true
```

6. To use the live backend and live dataset fetch path, set:

```bash
EXPO_PUBLIC_USE_MOCK_DATA=false
EXPO_PUBLIC_API_URL=http://localhost:4000
```

7. To enable richer address suggestions with Google Places Autocomplete, add a Google Maps Platform key:

```bash
PARKSMART_GOOGLE_MAPS_API_KEY=your_google_maps_key
```

The backend will use Google Places Autocomplete first when that key is present, then fall back to Nominatim, then to the bundled mock locations.

## API endpoints

- `GET /health`
- `GET /api/geocode?query=...`
- `POST /api/recommendations`

Example recommendation request:

```json
{
  "destination": {
    "id": "flinders-street-station",
    "label": "Flinders Street Station",
    "address": "Flinders St, Melbourne VIC 3000",
    "latitude": -37.8183,
    "longitude": 144.9671
  },
  "durationHours": 2,
  "preferenceWeight": 0.5,
  "maxBudget": 12,
  "maxWalkingDistanceMeters": 900,
  "sortPreset": "best-value"
}
```

## Recommendation logic

1. Fetch live sensor, bay, and restriction datasets.
2. Join sensors to bays with `marker_id` when enrichment is available.
3. Join sensors to restrictions with `bay_id`.
4. Keep only bays currently marked available.
5. Exclude special-use or non-public bays such as disabled-only, permit-only, and loading zones.
6. Exclude bays when the selected stay exceeds the active duration limit.
7. Exclude bays when the selected stay crosses into another restriction window.
8. Estimate price only when the dataset text explicitly includes a dollar rate.
9. Score results with normalized distance and normalized price, then return the top 5.

## Data safety rules in this MVP

- Price is never fabricated. If the data does not explicitly expose a usable rate, the UI shows `Price estimate unavailable`.
- If restriction logic becomes ambiguous because the stay crosses into a new restriction window, the bay is excluded instead of guessed.
- If timestamps look stale, the app warns that live parking data may be delayed.
- If live fetches fail, the backend falls back to bundled mock bays for local testing.

## Assumptions and limitations

- `All day` is treated as an 8-hour stay in this MVP.
- Restriction changes during a stay are handled conservatively. Some legally valid edge cases may be excluded rather than inferred.
- Public holidays are not fully modeled.
- Walking and driving distances are estimated from straight-line distance rather than a routing API.
- Google autocomplete requires a Google Maps Platform key with Places API (New) enabled.
- Destination suggestions shown from Google may require Google attribution/branding in a production release.
- City of Melbourne field names can evolve, so the backend uses tolerant key matching, but some live fields may still need adjustment after first real-data testing.
- Web support is limited for the native map screen. The map experience is best on iOS or Android.

## Future improvements

See [`/Users/michaelhuang/Documents/ParkingAssist/TODO.md`](/Users/michaelhuang/Documents/ParkingAssist/TODO.md).

## Data sources

- City of Melbourne on-street restrictions dataset: [data.melbourne.vic.gov.au/explore/dataset/on-street-car-park-bay-restrictions](https://data.melbourne.vic.gov.au/explore/dataset/on-street-car-park-bay-restrictions/)
- City of Melbourne open data portal: [data.melbourne.vic.gov.au](https://data.melbourne.vic.gov.au/)
- Expo create-expo docs: [docs.expo.dev/more/create-expo](https://docs.expo.dev/more/create-expo/)
- Google Places Autocomplete (New): [developers.google.com/maps/documentation/places/web-service/place-autocomplete](https://developers.google.com/maps/documentation/places/web-service/place-autocomplete)
- Google Place Details (New): [developers.google.com/maps/documentation/places/web-service/place-details](https://developers.google.com/maps/documentation/places/web-service/place-details)
