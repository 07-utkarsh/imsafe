import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  GestureResponderEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";

export function SosTabButton({
  onPress,
  focused,
}: {
  onPress?: (e: GestureResponderEvent) => void;
  focused?: boolean;
}) {
  const colors = useColors();
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.08,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <Animated.View
        style={[styles.halo, { transform: [{ scale: pulse }] }]}
        pointerEvents="none"
      />
      <Pressable
        onPress={(e) => {
          if (Platform.OS !== "web") {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
              () => {},
            );
          }
          onPress?.(e);
        }}
        accessibilityRole="button"
        accessibilityLabel="Open SOS"
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: focused ? colors.sosDeep : colors.sos,
            borderColor: colors.card,
            transform: [{ scale: pressed ? 0.94 : 1 }],
          },
        ]}
      >
        <MaterialCommunityIcons
          name="shield-alert"
          size={26}
          color="#FFFFFF"
        />
      </Pressable>
      <Text style={[styles.label, { color: colors.sos }]}>SOS</Text>
    </View>
  );
}

const SIZE = 60;

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "flex-start",
    width: 80,
    height: 80,
    marginTop: -22,
  },
  halo: {
    position: "absolute",
    top: 0,
    width: SIZE + 16,
    height: SIZE + 16,
    borderRadius: (SIZE + 16) / 2,
    backgroundColor: "rgba(225, 29, 72, 0.18)",
  },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    ...(Platform.OS === "web"
      ? { boxShadow: "0 8px 22px rgba(225,29,72,0.45)" }
      : {
          shadowColor: "#E11D48",
          shadowOpacity: 0.5,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 8 },
          elevation: 12,
        }),
  },
  label: {
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    letterSpacing: 1.2,
    marginTop: 4,
  },
});
