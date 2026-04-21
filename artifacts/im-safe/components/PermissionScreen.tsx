import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

export function PermissionScreen({
  status,
  onRetry,
}: {
  status: "requesting" | "denied" | "error";
  onRetry: () => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isDenied = status === "denied" || status === "error";
  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: colors.background,
          paddingTop:
            Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top,
        },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: colors.secondary }]}>
        <MaterialCommunityIcons
          name="shield-account"
          size={56}
          color={colors.primary}
        />
      </View>
      <Text style={[styles.title, { color: colors.foreground }]}>
        {isDenied ? "Location is needed to keep you safe" : "Getting your location…"}
      </Text>
      <Text style={[styles.body, { color: colors.mutedForeground }]}>
        {isDenied
          ? "I'm Safe uses your location to show nearby safety reviews and to share where you are with your trusted contacts in an emergency."
          : "We're warming up your map and finding nearby safety information."}
      </Text>
      {isDenied ? (
        <View style={styles.actions}>
          <Pressable
            onPress={onRetry}
            style={({ pressed }) => [
              styles.primaryBtn,
              { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 },
            ]}
          >
            <Feather name="refresh-cw" size={16} color="#FFFFFF" />
            <Text style={styles.primaryLabel}>Try again</Text>
          </Pressable>
          {Platform.OS !== "web" ? (
            <Pressable
              onPress={() => Linking.openSettings()}
              style={({ pressed }) => [
                styles.secondaryBtn,
                {
                  borderColor: colors.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Text style={[styles.secondaryLabel, { color: colors.foreground }]}>
                Open Settings
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 18,
  },
  iconWrap: {
    width: 110,
    height: 110,
    borderRadius: 55,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 24,
    textAlign: "center",
  },
  body: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    maxWidth: 320,
  },
  actions: {
    width: "100%",
    maxWidth: 320,
    gap: 10,
    marginTop: 12,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  primaryLabel: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 15,
  },
  secondaryBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
  },
  secondaryLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
});
