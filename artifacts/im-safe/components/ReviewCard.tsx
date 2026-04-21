import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useApp } from "@/context/AppContext";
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
  const { reportReview } = useApp();
  const [reporting, setReporting] = useState(false);
  const dist = origin
    ? distanceMeters(origin.lat, origin.lng, review.lat, review.lng)
    : null;
  const distLabel =
    dist == null
      ? null
      : dist < 1000
        ? `${Math.round(dist)} m away`
        : `${(dist / 1000).toFixed(1)} km away`;

  const onReport = async () => {
    setReporting(true);
    if (Platform.OS === "web") {
      const ok = typeof window !== "undefined"
        ? window.confirm("Report this review as inappropriate or fake?")
        : true;
      if (!ok) {
        setReporting(false);
        return;
      }
      await reportReview(review.id);
      setReporting(false);
      return;
    }
    Alert.alert(
      "Report this review?",
      "Reviews flagged by multiple people are hidden from the community.",
      [
        { text: "Cancel", style: "cancel", onPress: () => setReporting(false) },
        {
          text: "Report",
          style: "destructive",
          onPress: async () => {
            await reportReview(review.id);
            setReporting(false);
          },
        },
      ],
    );
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.badgeRow}>
          <SafetyBadge rating={review.rating} />
          {review.verified ? (
            <View
              style={[
                styles.verified,
                { backgroundColor: colors.secondary },
              ]}
            >
              <Feather name="check-circle" size={11} color={colors.primary} />
              <Text
                style={[
                  styles.verifiedLabel,
                  { color: colors.secondaryForeground },
                ]}
              >
                Verified
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.meta, { color: colors.mutedForeground }]}>
          {timeAgo(review.timestamp)}
        </Text>
      </View>
      <Text style={[styles.comment, { color: colors.foreground }]}>
        {review.comment}
      </Text>
      <View style={styles.footer}>
        <View style={styles.footerLeft}>
          {review.author ? (
            <Text style={[styles.author, { color: colors.mutedForeground }]}>
              by {review.author}
            </Text>
          ) : null}
          {distLabel ? (
            <Text style={[styles.dist, { color: colors.mutedForeground }]}>
              · {distLabel}
            </Text>
          ) : null}
        </View>
        <Pressable
          onPress={onReport}
          disabled={reporting}
          style={({ pressed }) => [styles.reportBtn, { opacity: pressed || reporting ? 0.5 : 1 }]}
          accessibilityLabel="Report review"
        >
          <Feather name="flag" size={13} color={colors.mutedForeground} />
          <Text style={[styles.reportLabel, { color: colors.mutedForeground }]}>
            Report
          </Text>
        </Pressable>
      </View>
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
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  verified: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  verifiedLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 10.5,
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
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  footerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flex: 1,
  },
  author: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
  },
  dist: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
  },
  reportBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  reportLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
  },
});
