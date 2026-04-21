import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomSheet } from "@/components/BottomSheet";
import { PermissionScreen } from "@/components/PermissionScreen";
import { ReviewCard } from "@/components/ReviewCard";
import { SafetyMap } from "@/components/SafetyMap";
import { SosButton } from "@/components/SosButton";
import { SosConfirmModal } from "@/components/SosConfirmModal";
import { SubmitReviewSheet } from "@/components/SubmitReviewSheet";
import { useApp } from "@/context/AppContext";
import { useLocation } from "@/context/LocationContext";
import { useColors } from "@/hooks/useColors";
import { aggregateSafety, distanceMeters } from "@/lib/geo";
import { triggerSos } from "@/lib/sos";
import { Rating } from "@/lib/storage";

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { coords, status, placeLabel, request, refresh } = useLocation();
  const { reviews, contacts, profile, addReview, seedIfNeeded, hydrated } =
    useApp();
  const [submitOpen, setSubmitOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);

  useEffect(() => {
    if (coords && hydrated && reviews.length === 0) {
      seedIfNeeded(coords.lat, coords.lng);
    }
  }, [coords, hydrated, reviews.length, seedIfNeeded]);

  const nearby = useMemo(() => {
    if (!coords) return [];
    return reviews
      .map((r) => ({
        review: r,
        d: distanceMeters(coords.lat, coords.lng, r.lat, r.lng),
      }))
      .filter((x) => x.d <= 800)
      .sort((a, b) => a.d - b.d)
      .map((x) => x.review);
  }, [coords, reviews]);

  const safety = useMemo(() => aggregateSafety(nearby), [nearby]);

  const onSubmitReview = async (rating: Rating, comment: string) => {
    if (!coords) return;
    await addReview({
      rating,
      comment,
      lat: coords.lat,
      lng: coords.lng,
      author: profile.name,
    });
  };

  const onSos = async () => {
    const c = (await refresh()) ?? coords;
    if (!c) return;
    await triggerSos(contacts, c, profile.name);
    setSosOpen(true);
  };

  const onResendSos = async () => {
    const c = (await refresh()) ?? coords;
    if (!c) return;
    await triggerSos(contacts, c, profile.name);
  };

  if (status === "denied" || status === "error" || status === "requesting") {
    if (status !== "requesting" || !coords) {
      return <PermissionScreen status={status} onRetry={request} />;
    }
  }

  const screenH = Dimensions.get("window").height;
  const peekHeight = Math.min(360, screenH * 0.4);
  const expandedHeight = Math.min(screenH * 0.78, screenH - 100);
  const tabHeight = Platform.OS === "web" ? 84 : 0;

  const safetyAccent =
    safety.rating === "safe"
      ? colors.safe
      : safety.rating === "unsafe"
        ? colors.unsafe
        : safety.rating === "moderate"
          ? colors.moderate
          : colors.primary;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <SafetyMap coords={coords} reviews={nearby} onRecenter={refresh} />

      <View
        style={[
          styles.topBar,
          {
            paddingTop:
              Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top + 6,
          },
        ]}
        pointerEvents="box-none"
      >
        <View style={[styles.brand, { backgroundColor: colors.card }]}>
          <View
            style={[styles.brandDot, { backgroundColor: colors.primary }]}
          />
          <Text style={[styles.brandText, { color: colors.foreground }]}>
            I'm Safe
          </Text>
        </View>
        <Pressable
          onPress={() => router.push("/settings")}
          style={({ pressed }) => [
            styles.iconBtn,
            { backgroundColor: colors.card, opacity: pressed ? 0.8 : 1 },
          ]}
          accessibilityLabel="Open settings"
        >
          <Feather name="user" size={18} color={colors.foreground} />
        </Pressable>
      </View>

      <View
        style={[
          styles.sosWrap,
          { bottom: peekHeight + tabHeight + 14 },
        ]}
        pointerEvents="box-none"
      >
        <SosButton holdMs={profile.sosHoldDurationMs} onTrigger={onSos} />
      </View>

      <BottomSheet peekHeight={peekHeight} expandedHeight={expandedHeight}>
        <View style={styles.sheetHeader}>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.placeLabel, { color: colors.mutedForeground }]}
              numberOfLines={1}
            >
              <Feather name="map-pin" size={12} color={colors.primary} />{" "}
              {placeLabel ?? "Your area"}
            </Text>
            <View style={styles.scoreRow}>
              <View
                style={[
                  styles.scoreDot,
                  { backgroundColor: safetyAccent },
                ]}
              />
              <Text
                style={[styles.scoreLabel, { color: colors.foreground }]}
              >
                {safety.label}
              </Text>
              <Text style={[styles.scoreSub, { color: colors.mutedForeground }]}>
                · {nearby.length} {nearby.length === 1 ? "review" : "reviews"} nearby
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => {
              if (Platform.OS !== "web") {
                Haptics.selectionAsync().catch(() => {});
              }
              setSubmitOpen(true);
            }}
            style={({ pressed }) => [
              styles.cta,
              {
                backgroundColor: colors.primary,
                opacity: pressed ? 0.9 : 1,
              },
            ]}
          >
            <Feather name="edit-3" size={15} color="#FFFFFF" />
            <Text style={styles.ctaLabel}>Review</Text>
          </Pressable>
        </View>

        <FlatList
          data={nearby}
          keyExtractor={(r) => r.id}
          renderItem={({ item }) => (
            <ReviewCard review={item} origin={coords} />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View
                style={[
                  styles.emptyIcon,
                  { backgroundColor: colors.secondary },
                ]}
              >
                <Feather name="message-square" size={22} color={colors.primary} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                Be the first voice here
              </Text>
              <Text style={[styles.emptyBody, { color: colors.mutedForeground }]}>
                No reviews within 800m yet. Share what this area feels like to
                help others stay safe.
              </Text>
            </View>
          }
        />
      </BottomSheet>

      <SubmitReviewSheet
        visible={submitOpen}
        onClose={() => setSubmitOpen(false)}
        onSubmit={onSubmitReview}
        placeLabel={placeLabel}
      />
      <SosConfirmModal
        visible={sosOpen}
        onClose={() => setSosOpen(false)}
        onResend={onResendSos}
        contactsCount={contacts.length}
        locationLabel={placeLabel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    position: "absolute",
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    ...(Platform.OS === "web"
      ? { boxShadow: "0 4px 16px rgba(20,12,40,0.12)" }
      : {
          shadowColor: "#000",
          shadowOpacity: 0.12,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 4,
        }),
  },
  brandDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  brandText: {
    fontFamily: "Inter_700Bold",
    fontSize: 15,
    letterSpacing: 0.2,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "web"
      ? { boxShadow: "0 4px 16px rgba(20,12,40,0.12)" }
      : {
          shadowColor: "#000",
          shadowOpacity: 0.12,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 4,
        }),
  },
  sosWrap: {
    position: "absolute",
    right: 18,
    alignItems: "center",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 14,
  },
  placeLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
  },
  scoreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  scoreDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  scoreLabel: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
  },
  scoreSub: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  ctaLabel: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 13,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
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
});

// silence unused Animated import warning when bundler tree-shakes
void Animated;
