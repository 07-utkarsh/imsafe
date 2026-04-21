import { Feather } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useLocation } from "@/context/LocationContext";
import { useColors } from "@/hooks/useColors";
import { distanceMeters, timeAgo } from "@/lib/geo";
import { ReviewCard } from "@/components/ReviewCard";

type FeedItem =
  | { kind: "alert"; id: string; timestamp: number; data: ReturnType<typeof useApp>["communityAlerts"][number]; distance: number | null }
  | { kind: "review"; id: string; timestamp: number; data: ReturnType<typeof useApp>["reviews"][number]; distance: number | null };

export default function FeedScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { coords, placeLabel } = useLocation();
  const { reviews, communityAlerts, online, pendingOutbox, refreshCommunity } =
    useApp();
  const [refreshing, setRefreshing] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);

  useEffect(() => {
    if (!coords) return;
    let cancelled = false;
    (async () => {
      await refreshCommunity(coords.lat, coords.lng);
      if (!cancelled) setLoadedOnce(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [coords, refreshCommunity]);

  const items: FeedItem[] = useMemo(() => {
    const list: FeedItem[] = [];
    for (const a of communityAlerts) {
      const d = coords ? distanceMeters(coords.lat, coords.lng, a.lat, a.lng) : null;
      list.push({
        kind: "alert",
        id: `alert-${a.id}`,
        timestamp: a.timestamp,
        data: a,
        distance: d,
      });
    }
    for (const r of reviews.slice(0, 30)) {
      const d = coords ? distanceMeters(coords.lat, coords.lng, r.lat, r.lng) : null;
      list.push({
        kind: "review",
        id: `review-${r.id}`,
        timestamp: r.timestamp,
        data: r,
        distance: d,
      });
    }
    return list.sort((a, b) => b.timestamp - a.timestamp);
  }, [communityAlerts, reviews, coords]);

  const onRefresh = async () => {
    if (!coords) return;
    setRefreshing(true);
    await refreshCommunity(coords.lat, coords.lng);
    setRefreshing(false);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={{
          paddingTop:
            Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top + 8,
          paddingHorizontal: 22,
          paddingBottom: 6,
        }}
      >
        <Text style={[styles.eyebrow, { color: colors.primary }]}>
          Live Safety Feed
        </Text>
        <Text style={[styles.title, { color: colors.foreground }]}>
          What's happening near you
        </Text>
        <Text style={[styles.sub, { color: colors.mutedForeground }]}>
          {placeLabel ?? "Your area"} · within 5 km
        </Text>
        {!online || pendingOutbox > 0 ? (
          <View
            style={[
              styles.offlineBanner,
              { backgroundColor: colors.moderateSoft },
            ]}
          >
            <Feather name="wifi-off" size={14} color={colors.moderate} />
            <Text style={[styles.offlineText, { color: colors.moderate }]}>
              {online ? "Sending queued items…" : "Offline mode"}
              {pendingOutbox > 0
                ? ` · ${pendingOutbox} pending`
                : ""}
            </Text>
          </View>
        ) : null}
      </View>

      <FlatList
        data={items}
        keyExtractor={(it) => it.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={[
          styles.listContent,
          {
            paddingBottom:
              Platform.OS === "web" ? 96 + 24 : insets.bottom + 24,
          },
        ]}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            {!loadedOnce && coords ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                <View
                  style={[styles.emptyIcon, { backgroundColor: colors.secondary }]}
                >
                  <Feather name="activity" size={22} color={colors.primary} />
                </View>
                <Text
                  style={[styles.emptyTitle, { color: colors.foreground }]}
                >
                  No activity yet
                </Text>
                <Text
                  style={[styles.emptyBody, { color: colors.mutedForeground }]}
                >
                  Reviews and SOS alerts from people near you show up here in
                  real time.
                </Text>
              </>
            )}
          </View>
        }
        renderItem={({ item }) =>
          item.kind === "alert" ? (
            <AlertCard
              alert={item.data}
              distance={item.distance}
            />
          ) : (
            <View>
              <ReviewCard review={item.data} origin={coords} />
            </View>
          )
        }
      />
    </View>
  );
}

function AlertCard({
  alert,
  distance,
}: {
  alert: ReturnType<typeof useApp>["communityAlerts"][number];
  distance: number | null;
}) {
  const colors = useColors();
  const distLabel =
    distance == null
      ? null
      : distance < 1000
        ? `${Math.round(distance)} m away`
        : `${(distance / 1000).toFixed(1)} km away`;
  const mapsUrl = `https://maps.google.com/?q=${alert.lat.toFixed(6)},${alert.lng.toFixed(6)}`;
  return (
    <View
      style={[
        styles.alertCard,
        { backgroundColor: colors.card, borderColor: colors.unsafe },
      ]}
    >
      <View style={styles.alertHeader}>
        <View
          style={[
            styles.pulseDot,
            { backgroundColor: colors.unsafe },
          ]}
        />
        <Text style={[styles.alertEyebrow, { color: colors.unsafe }]}>
          SOS · {timeAgo(alert.timestamp)}
        </Text>
      </View>
      <Text style={[styles.alertTitle, { color: colors.foreground }]}>
        {alert.name ? `${alert.name} needs help nearby` : "Someone nearby needs help"}
      </Text>
      <Text style={[styles.alertBody, { color: colors.mutedForeground }]}>
        {distLabel ? `${distLabel} · ` : ""}
        Live location was shared with their trusted contacts.
      </Text>
      <View style={styles.alertActions}>
        <Pressable
          onPress={() => Linking.openURL(mapsUrl)}
          style={({ pressed }) => [
            styles.alertBtn,
            { backgroundColor: colors.unsafe, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Feather name="map-pin" size={14} color="#FFFFFF" />
          <Text style={styles.alertBtnLabel}>View location</Text>
        </Pressable>
        {alert.phone ? (
          <Pressable
            onPress={() => Linking.openURL(`tel:${alert.phone}`)}
            style={({ pressed }) => [
              styles.alertBtnGhost,
              { borderColor: colors.unsafe, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Feather name="phone" size={14} color={colors.unsafe} />
            <Text style={[styles.alertBtnGhostLabel, { color: colors.unsafe }]}>
              Call
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  eyebrow: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 26,
    marginTop: -2,
  },
  sub: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    marginTop: 4,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginTop: 12,
  },
  offlineText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  empty: {
    alignItems: "center",
    padding: 28,
    gap: 10,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    textAlign: "center",
  },
  emptyBody: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    maxWidth: 280,
  },
  alertCard: {
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 14,
    gap: 8,
  },
  alertHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  pulseDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  alertEyebrow: {
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  alertTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
  },
  alertBody: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    lineHeight: 19,
  },
  alertActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 6,
  },
  alertBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  alertBtnLabel: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 12,
  },
  alertBtnGhost: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  alertBtnGhostLabel: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
  },
});
