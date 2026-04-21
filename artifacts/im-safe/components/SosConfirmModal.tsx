import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

export function SosConfirmModal({
  visible,
  onClose,
  onResend,
  contactsCount,
  locationLabel,
}: {
  visible: boolean;
  onClose: () => void;
  onResend: () => void;
  contactsCount: number;
  locationLabel: string | null;
}) {
  const colors = useColors();
  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={[styles.wrap, { backgroundColor: colors.overlay }]}>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={[styles.iconWrap, { backgroundColor: colors.sos }]}>
            <MaterialCommunityIcons
              name="shield-check"
              size={36}
              color="#FFFFFF"
            />
          </View>
          <Text style={[styles.title, { color: colors.foreground }]}>
            Alert prepared
          </Text>
          <Text style={[styles.body, { color: colors.mutedForeground }]}>
            {contactsCount > 0
              ? `Your message app opened with your live location ready to send to ${contactsCount} trusted contact${contactsCount === 1 ? "" : "s"}.`
              : "Your message app opened with your live location. Add emergency contacts so we can preselect recipients next time."}
          </Text>
          {locationLabel ? (
            <View style={[styles.locRow, { backgroundColor: colors.muted }]}>
              <Feather name="map-pin" size={14} color={colors.primary} />
              <Text style={[styles.locText, { color: colors.foreground }]}>
                {locationLabel}
              </Text>
            </View>
          ) : null}
          <View style={styles.actions}>
            <Pressable
              onPress={onResend}
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor: colors.muted,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Feather name="refresh-cw" size={16} color={colors.foreground} />
              <Text
                style={[styles.btnLabel, { color: colors.foreground }]}
              >
                Resend
              </Text>
            </Pressable>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor: colors.primary,
                  opacity: pressed ? 0.9 : 1,
                  flex: 1,
                },
              ]}
            >
              <Text style={[styles.btnLabel, { color: "#FFFFFF" }]}>Done</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 28,
    padding: 24,
    alignItems: "center",
    gap: 14,
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    textAlign: "center",
  },
  body: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  locRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  locText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
    marginTop: 8,
  },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
  },
  btnLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
});
