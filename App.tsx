import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { View } from "react-native";

import { HomeScreen } from "./src/screens/HomeScreen";
import { MapScreen } from "./src/screens/MapScreen";
import { ResultsScreen } from "./src/screens/ResultsScreen";
import { SpotDetailScreen } from "./src/screens/SpotDetailScreen";
import { colors } from "./src/lib/theme";
import {
  ParkingRecommendation,
  RecommendationResponse,
  SearchFilters,
} from "./shared/types";

type AppRoute =
  | {
      name: "home";
    }
  | {
      name: "results";
      filters: SearchFilters;
      response: RecommendationResponse;
    }
  | {
      name: "map";
      filters: SearchFilters;
      response: RecommendationResponse;
      selectedRecommendationId?: string;
    }
  | {
      name: "detail";
      filters: SearchFilters;
      response: RecommendationResponse;
      recommendation: ParkingRecommendation;
      backTarget: "results" | "map";
    };

export default function App() {
  const [route, setRoute] = useState<AppRoute>({ name: "home" });
  const [lastFilters, setLastFilters] = useState<SearchFilters | null>(null);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style="dark" />
      {route.name === "home" ? (
        <HomeScreen
          initialFilters={lastFilters}
          onResults={(filters, response) => {
            setLastFilters(filters);
            setRoute({ name: "results", filters, response });
          }}
        />
      ) : null}

      {route.name === "results" ? (
        <ResultsScreen
          filters={route.filters}
          response={route.response}
          onBack={() => setRoute({ name: "home" })}
          onOpenMap={(selectedRecommendationId) =>
            setRoute({
              name: "map",
              filters: route.filters,
              response: route.response,
              selectedRecommendationId,
            })
          }
          onOpenDetail={(recommendation) =>
            setRoute({
              name: "detail",
              filters: route.filters,
              response: route.response,
              recommendation,
              backTarget: "results",
            })
          }
        />
      ) : null}

      {route.name === "map" ? (
        <MapScreen
          filters={route.filters}
          response={route.response}
          selectedRecommendationId={route.selectedRecommendationId}
          onBack={() =>
            setRoute({
              name: "results",
              filters: route.filters,
              response: route.response,
            })
          }
          onOpenDetail={(recommendation) =>
            setRoute({
              name: "detail",
              filters: route.filters,
              response: route.response,
              recommendation,
              backTarget: "map",
            })
          }
        />
      ) : null}

      {route.name === "detail" ? (
        <SpotDetailScreen
          destination={route.response.destination}
          recommendation={route.recommendation}
          onBack={() => {
            if (route.backTarget === "map") {
              setRoute({
                name: "map",
                filters: route.filters,
                response: route.response,
                selectedRecommendationId: route.recommendation.id,
              });
              return;
            }

            setRoute({
              name: "results",
              filters: route.filters,
              response: route.response,
            });
          }}
          onOpenMap={() =>
            setRoute({
              name: "map",
              filters: route.filters,
              response: route.response,
              selectedRecommendationId: route.recommendation.id,
            })
          }
        />
      ) : null}
    </View>
  );
}
