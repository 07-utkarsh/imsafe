import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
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
import Svg, { Circle } from "react-native-svg";
import { useColors } from "@/hooks/useColors";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const SIZE = 96;
const STROKE = 6;
const RADIUS = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * RADIUS;

export function SosButton({
  holdMs,
  onTrigger,
}: {
  holdMs: number;
  onTrigger: () => void;
}) {
  const colors = useColors();
  const progress = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const [holding, setHolding] = useState(false);
  const triggeredRef = useRef(false);
  const hapticTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.06,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const startHold = (_e: GestureResponderEvent) => {
    triggeredRef.current = false;
    setHolding(true);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      hapticTimerRef.current = setInterval(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }, 300);
    }
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: holdMs,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished && !triggeredRef.current) {
        triggeredRef.current = true;
        if (Platform.OS !== "web") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
            () => {},
          );
        }
        onTrigger();
        cleanup();
      }
    });
  };

  const cleanup = () => {
    setHolding(false);
    Animated.timing(progress, {
      toValue: 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
    if (hapticTimerRef.current) {
      clearInterval(hapticTimerRef.current);
      hapticTimerRef.current = null;
    }
  };

  const cancelHold = () => {
    if (triggeredRef.current) return;
    progress.stopAnimation();
    cleanup();
  };

  const strokeDashoffset = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [CIRC, 0],
  });

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <Animated.View style={{ transform: [{ scale: pulse }] }}>
        <Pressable
          onPressIn={startHold}
          onPressOut={cancelHold}
          delayLongPress={9999}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: pressed || holding ? colors.sosDeep : colors.sos,
              shadowColor: colors.sos,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Hold for SOS"
        >
          <Svg
            width={SIZE}
            height={SIZE}
            style={StyleSheet.absoluteFill}
          >
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              stroke="rgba(255,255,255,0.25)"
              strokeWidth={STROKE}
              fill="transparent"
            />
            <AnimatedCircle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              stroke="#FFFFFF"
              strokeWidth={STROKE}
              strokeLinecap="round"
              fill="transparent"
              strokeDasharray={`${CIRC} ${CIRC}`}
              strokeDashoffset={strokeDashoffset}
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            />
          </Svg>
          <MaterialCommunityIcons
            name="shield-alert"
            size={34}
            color="#FFFFFF"
          />
          <Text style={styles.label}>SOS</Text>
        </Pressable>
      </Animated.View>
      <Text style={[styles.hint, { color: colors.mutedForeground }]}>
        {holding ? "Keep holding…" : "Hold for emergency"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    gap: 6,
  },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  label: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    letterSpacing: 2,
    marginTop: 2,
  },
  hint: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    textAlign: "center",
  },
});
