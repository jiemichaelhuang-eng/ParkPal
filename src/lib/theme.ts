import { Platform } from "react-native";

export const colors = {
  background: "#f6f2ea",
  surface: "#fffdf9",
  surfaceAlt: "#ece3d6",
  border: "#d7ccbb",
  text: "#14202b",
  textMuted: "#657286",
  primary: "#0f766e",
  primarySoft: "#d8f0ed",
  accent: "#d96645",
  accentSoft: "#f9e0d5",
  gold: "#c58b2c",
  goldSoft: "#f7ebce",
  warning: "#9a5b16",
  warningSoft: "#fff1dc",
  success: "#226b41",
  successSoft: "#dff4e6",
  danger: "#b42318",
  dangerSoft: "#fce7e5",
  shadow: "#0b17261a",
};

export const radii = {
  card: 24,
  medium: 18,
  small: 14,
  pill: 999,
};

export const spacing = {
  screen: 20,
  card: 18,
  section: 24,
};

export const shadow = Platform.select({
  ios: {
    shadowColor: "#17202a",
    shadowOpacity: 0.09,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
  },
  android: {
    elevation: 4,
  },
  default: {
    boxShadow: "0px 10px 20px rgba(23, 32, 42, 0.09)",
  },
});
