import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

const STEPS: { title: string; body: string; icon: keyof typeof Feather.glyphMap }[] = [
  {
    icon: "wind",
    title: "Breathe — 4 in, 4 hold, 6 out",
    body: "Slow your breathing. It calms your body and helps you think clearly. Repeat for one minute.",
  },
  {
    icon: "navigation",
    title: "Move toward people and light",
    body: "Walk to the nearest open shop, well-lit street, bus stop, or anywhere with other people around.",
  },
  {
    icon: "phone-call",
    title: "Stay on a call",
    body: "Call your primary contact and keep the line open. If they don't answer, call 911 / your local emergency number.",
  },
  {
    icon: "smartphone",
    title: "Keep your phone in your hand",
    body: "Don't put it back in your bag. Your live location is being shared and audio is recording.",
  },
  {
    icon: "eye",
    title: "Notice your surroundings",
    body: "Faces, vehicles, signs, license plates. If you can, snap quick photos.",
  },
  {
    icon: "shield",
    title: "Trust your instincts",
    body: "If something feels wrong, it is. You don't have to be polite. Walk into a shop, stop a stranger, ask for help.",
  },
];

export default function CalmModeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [breathPhase, setBreathPhase] = useState<"in" | "hold" | "out">("in");
  const scale = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    let cancelled = false;
    const loop = () => {
      if (cancelled) return;
      setBreathPhase("in");
      Animated.timing(scale, {
        toValue: 1,
        duration: 4000,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }).start(() => {
        if (cancelled) return;
        setBreathPhase("hold");
        setTimeout(() => {
          if (cancelled) return;
          setBreathPhase("out");
          Animated.timing(scale, {
            toValue: 0.6,
            duration: 6000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }).start(() => loop());
        }, 4000);
      });
    };
    loop();
    return () => {
      cancelled = true;
    };
  }, [scale]);

  const breathLabel =
    breathPhase === "in"
      ? "Breathe in…"
      : breathPhase === "hold"
        ? "Hold…"
        : "Breathe out…";

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop:
              Platform.OS === "web" ? Math.max(insets.top + 8, 24) : insets.top + 16,
            paddingBottom: insets.bottom + 28,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.backBtn, { backgroundColor: colors.card }]}
            accessibilityLabel="Go back"
          >
            <Feather name="chevron-left" size={20} color={colors.foreground} />
          </Pressable>
          <Text style={[styles.eyebrow, { color: colors.primary }]}>Calm Mode</Text>
          <View style={{ width: 40 }} />
        </View>

        <Text style={[styles.title, { color: colors.foreground }]}>
          You're not alone. Help is on the way.
        </Text>
        <Text style={[styles.sub, { color: colors.mutedForeground }]}>
          Follow these steps. Your trusted contacts already know your live
          location.
        </Text>

        <View style={styles.breatherWrap}>
          <Animated.View
            style={[
              styles.breather,
              {
                backgroundColor: colors.primary,
                transform: [{ scale }],
              },
            ]}
          />
          <Text style={[styles.breathLabel, { color: colors.foreground }]}>
            {breathLabel}
          </Text>
        </View>

        <View style={{ gap: 12, marginTop: 8 }}>
          {STEPS.map((s, i) => (
            <View
              key={s.title}
              style={[
                styles.step,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View
                style={[styles.stepIcon, { backgroundColor: colors.secondary }]}
              >
                <Feather name={s.icon} size={18} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.stepNum, { color: colors.mutedForeground }]}>
                  Step {i + 1}
                </Text>
                <Text style={[styles.stepTitle, { color: colors.foreground }]}>
                  {s.title}
                </Text>
                <Text style={[styles.stepBody, { color: colors.mutedForeground }]}>
                  {s.body}
                </Text>
              </View>
            </View>
          ))}
        </View>

        <Pressable
          onPress={() => router.replace("/sos")}
          style={({ pressed }) => [
            styles.exitBtn,
            { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Text style={styles.exitLabel}>Back to SOS controls</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 22, gap: 14 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  eyebrow: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 24,
    lineHeight: 30,
    marginTop: 6,
  },
  sub: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 21,
  },
  breatherWrap: {
    alignItems: "center",
    justifyContent: "center",
    height: 220,
    marginVertical: 6,
  },
  breather: {
    width: 180,
    height: 180,
    borderRadius: 90,
    opacity: 0.18,
    position: "absolute",
  },
  breathLabel: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
  },
  step: {
    flexDirection: "row",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  stepIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNum: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  stepTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 15,
    marginTop: 2,
  },
  stepBody: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  exitBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 18,
  },
  exitLabel: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 14,
  },
});
