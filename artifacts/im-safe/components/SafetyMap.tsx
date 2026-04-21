import { Feather } from "@expo/vector-icons";
import React, { useEffect, useMemo, useRef } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { Coords } from "@/context/LocationContext";
import { Review } from "@/lib/storage";
import {
  Circle as RawCircle,
  MapView as RawMapView,
  Marker as RawMarker,
  PROVIDER_DEFAULT,
  isMapsAvailable,
} from "./MapShim";

const MapView = RawMapView as unknown as React.ComponentType<any>;
const Marker = RawMarker as unknown as React.ComponentType<any>;
const Circle = RawCircle as unknown as React.ComponentType<any>;

function ratingColor(
  rating: Review["rating"],
  c: ReturnType<typeof useColors>,
): string {
  if (rating === "safe") return c.safe;
  if (rating === "moderate") return c.moderate;
  return c.unsafe;
}

export function SafetyMap({
  coords,
  reviews,
  onRecenter,
}: {
  coords: Coords | null;
  reviews: Review[];
  onRecenter: () => void;
}) {
  const colors = useColors();
  const mapRef = useRef<any>(null);

  const region = useMemo(() => {
    if (!coords) return null;
    return {
      latitude: coords.lat,
      longitude: coords.lng,
      latitudeDelta: 0.012,
      longitudeDelta: 0.012,
    };
  }, [coords]);

  useEffect(() => {
    if (mapRef.current && region) {
      mapRef.current.animateToRegion?.(region, 600);
    }
  }, [region]);

  if (!isMapsAvailable || !MapView || !Marker || !Circle) {
    return (
      <WebMapFallback coords={coords} reviews={reviews} onRecenter={onRecenter} />
    );
  }

  return (
    <View style={styles.wrap}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={PROVIDER_DEFAULT}
        initialRegion={region ?? undefined}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
      >
        {reviews.map((r) => (
          <React.Fragment key={r.id}>
            <Circle
              center={{ latitude: r.lat, longitude: r.lng }}
              radius={70}
              fillColor={`${ratingColor(r.rating, colors)}33`}
              strokeColor={ratingColor(r.rating, colors)}
              strokeWidth={1}
            />
            <Marker
              coordinate={{ latitude: r.lat, longitude: r.lng }}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges={false}
            >
              <View
                style={[
                  styles.dot,
                  { backgroundColor: ratingColor(r.rating, colors) },
                ]}
              />
            </Marker>
          </React.Fragment>
        ))}
      </MapView>
      <RecenterButton onPress={onRecenter} />
    </View>
  );
}

function RecenterButton({ onPress }: { onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.recenter,
        {
          backgroundColor: colors.card,
          shadowColor: "#000",
          opacity: pressed ? 0.8 : 1,
        },
      ]}
      accessibilityLabel="Recenter map"
    >
      <Feather name="navigation" size={18} color={colors.primary} />
    </Pressable>
  );
}

function WebMapFallback({
  coords,
  reviews,
  onRecenter,
}: {
  coords: Coords | null;
  reviews: Review[];
  onRecenter: () => void;
}) {
  const colors = useColors();
  return (
    <View style={[styles.wrap, { backgroundColor: colors.secondary }]}>
      <View style={styles.fallbackInner}>
        <Feather name="map" size={28} color={colors.primary} />
        <Text style={[styles.fallbackTitle, { color: colors.foreground }]}>
          Live map opens on mobile
        </Text>
        <Text style={[styles.fallbackBody, { color: colors.mutedForeground }]}>
          {coords
            ? `Tracking ${reviews.length} nearby ${reviews.length === 1 ? "review" : "reviews"} around your location.`
            : "Waiting for your location…"}
        </Text>
        <View style={styles.legendRow}>
          <Legend color={colors.safe} label="Safe" />
          <Legend color={colors.moderate} label="Moderate" />
          <Legend color={colors.unsafe} label="Unsafe" />
        </View>
      </View>
      <RecenterButton onPress={onRecenter} />
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  const colors = useColors();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={[styles.legendLabel, { color: colors.foreground }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    overflow: "hidden",
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    ...(Platform.OS === "web"
      ? { boxShadow: "0 1px 4px rgba(0,0,0,0.3)" }
      : {
          shadowColor: "#000",
          shadowOpacity: 0.3,
          shadowRadius: 3,
          shadowOffset: { width: 0, height: 1 },
        }),
  },
  recenter: {
    position: "absolute",
    bottom: 16,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  fallbackInner: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 10,
  },
  fallbackTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    textAlign: "center",
  },
  fallbackBody: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    textAlign: "center",
    maxWidth: 280,
  },
  legendRow: {
    flexDirection: "row",
    gap: 16,
    marginTop: 12,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
  },
});
