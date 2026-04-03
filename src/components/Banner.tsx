import { StyleSheet, Text, View } from "react-native";

import { colors, radii } from "../lib/theme";

interface BannerProps {
  tone?: "info" | "warning";
  message: string;
}

export function Banner({ tone = "info", message }: BannerProps) {
  const containerStyle =
    tone === "warning" ? styles.warningContainer : styles.infoContainer;
  const textStyle = tone === "warning" ? styles.warningText : styles.infoText;

  return (
    <View style={[styles.container, containerStyle]}>
      <Text style={[styles.text, textStyle]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radii.medium,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  infoContainer: {
    backgroundColor: colors.primarySoft,
  },
  warningContainer: {
    backgroundColor: colors.warningSoft,
  },
  text: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: "600",
  },
  infoText: {
    color: colors.primary,
  },
  warningText: {
    color: colors.warning,
  },
});
