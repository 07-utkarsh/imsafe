import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  PanResponder,
  Platform,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";
import { useColors } from "@/hooks/useColors";

type Snap = "peek" | "expanded";

export function BottomSheet({
  peekHeight,
  expandedHeight,
  initial = "peek",
  onSnapChange,
  children,
  style,
}: {
  peekHeight: number;
  expandedHeight: number;
  initial?: Snap;
  onSnapChange?: (s: Snap) => void;
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  const colors = useColors();
  const screen = Dimensions.get("window").height;
  const peekTop = screen - peekHeight;
  const expandedTop = screen - expandedHeight;
  const [snap, setSnap] = useState<Snap>(initial);
  const translateY = useRef(
    new Animated.Value(initial === "peek" ? peekTop : expandedTop),
  ).current;
  const startY = useRef(initial === "peek" ? peekTop : expandedTop);

  useEffect(() => {
    Animated.spring(translateY, {
      toValue: snap === "peek" ? peekTop : expandedTop,
      useNativeDriver: true,
      bounciness: 4,
      speed: 14,
    }).start();
    onSnapChange?.(snap);
  }, [snap, peekTop, expandedTop, translateY, onSnapChange]);

  const responder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dy) > 6,
      onPanResponderGrant: () => {
        translateY.stopAnimation((v) => {
          startY.current = v;
        });
      },
      onPanResponderMove: (_e, g) => {
        const next = Math.min(
          Math.max(startY.current + g.dy, expandedTop - 30),
          peekTop + 80,
        );
        translateY.setValue(next);
      },
      onPanResponderRelease: (_e, g) => {
        const projected = startY.current + g.dy + g.vy * 120;
        const mid = (peekTop + expandedTop) / 2;
        const target: Snap = projected < mid ? "expanded" : "peek";
        setSnap(target);
      },
    }),
  ).current;

  return (
    <Animated.View
      style={[
        styles.sheet,
        {
          height: expandedHeight + 80,
          backgroundColor: colors.card,
          shadowColor: "#000",
          transform: [{ translateY }],
        },
        style,
      ]}
    >
      <View {...responder.panHandlers} style={styles.handleZone}>
        <View style={[styles.handle, { backgroundColor: colors.border }]} />
      </View>
      <View style={styles.content}>{children}</View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -6 },
    elevation: 20,
    overflow: "hidden",
    ...(Platform.OS === "web" ? { boxShadow: "0 -10px 30px rgba(20,12,40,0.12)" } : null),
  },
  handleZone: {
    paddingTop: 10,
    paddingBottom: 6,
    alignItems: "center",
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 999,
  },
  content: {
    flex: 1,
  },
});
