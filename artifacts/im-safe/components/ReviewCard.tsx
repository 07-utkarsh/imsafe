import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { Review } from "@/lib/storage";
import { distanceMeters, timeAgo } from "@/lib/geo";
import { SafetyBadge } from "./SafetyBadge";

export function ReviewCard({
  review,
  origin,
}: {
  review: Review;
  origin?: { lat: number; lng: number } | null;
}) {
  const colors = useColors();
  const dist = origin
    ? distanceMeters(origin.lat, origin.lng, review.lat, review.lng)
    : null;
  const distLabel =
    dist == null
      ? null
      : dist < 1000
        ? `${Math.round(dist)} m away`
        : `${(dist / 1000).toFixed(1)} km away`;
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={styles.row}>
        <SafetyBadge rating={review.rating} />
        <Text style={[styles.meta, { color: colors.mutedForeground }]}>
          {timeAgo(review.timestamp)}
        </Text>
      </View>
      <Text style={[styles.comment, { color: colors.foreground }]}>
        {review.comment}
      </Text>
      {distLabel ? (
        <Text style={[styles.dist, { color: colors.mutedForeground }]}>
          {distLabel}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  meta: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
  },
  comment: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    lineHeight: 21,
  },
  dist: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
  },
});
