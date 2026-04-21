import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

type Rating = "safe" | "moderate" | "unsafe";

const META: Record<
  Rating,
  { label: string; icon: keyof typeof Feather.glyphMap }
> = {
  safe: { label: "Safe", icon: "shield" },
  moderate: { label: "Moderate", icon: "alert-circle" },
  unsafe: { label: "Unsafe", icon: "alert-triangle" },
};

export function SafetyBadge({
  rating,
  size = "md",
}: {
  rating: Rating;
  size?: "sm" | "md";
}) {
  const colors = useColors();
  const meta = META[rating];
  const bg =
    rating === "safe"
      ? colors.safeSoft
      : rating === "moderate"
        ? colors.moderateSoft
        : colors.unsafeSoft;
  const fg =
    rating === "safe"
      ? colors.safe
      : rating === "moderate"
        ? colors.moderate
        : colors.unsafe;
  const padV = size === "sm" ? 4 : 6;
  const padH = size === "sm" ? 8 : 10;
  const fontSize = size === "sm" ? 11 : 12;
  const iconSize = size === "sm" ? 11 : 13;
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: bg,
          paddingVertical: padV,
          paddingHorizontal: padH,
        },
      ]}
    >
      <Feather name={meta.icon} size={iconSize} color={fg} />
      <Text style={[styles.label, { color: fg, fontSize }]}>{meta.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  label: {
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.2,
  },
});
