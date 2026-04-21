import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SosButton } from "@/components/SosButton";
import { SosConfirmModal } from "@/components/SosConfirmModal";
import { useApp } from "@/context/AppContext";
import { useLocation } from "@/context/LocationContext";
import { useColors } from "@/hooks/useColors";
import { triggerSos } from "@/lib/sos";

export default function SosScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { contacts, profile } = useApp();
  const { coords, refresh, placeLabel } = useLocation();
  const [open, setOpen] = useState(false);

  const onTrigger = async () => {
    const c = (await refresh()) ?? coords;
    if (!c) return;
    await triggerSos(contacts, c, profile.name);
    setOpen(true);
  };

  const onResend = async () => {
    const c = (await refresh()) ?? coords;
    if (!c) return;
    await triggerSos(contacts, c, profile.name);
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop:
            Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top + 8,
          paddingBottom:
            Platform.OS === "web" ? 96 + 16 : insets.bottom + 16,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.eyebrow, { color: colors.sos }]}>Emergency</Text>
      <Text style={[styles.title, { color: colors.foreground }]}>
        Send an SOS
      </Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        Press and hold the button. Your live location will be shared with your
        emergency contacts.
      </Text>

      <View style={styles.buttonStage}>
        <SosButton
          holdMs={profile.sosHoldDurationMs}
          onTrigger={onTrigger}
        />
      </View>

      <View
        style={[
          styles.statusCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <StatusRow
          icon="users"
          title={`${contacts.length} ${contacts.length === 1 ? "contact" : "contacts"} ready`}
          body={
            contacts.length === 0
              ? "Add at least one trusted contact so help knows where to find you."
              : `We'll text everyone in your circle.${
                  contacts.find((c) => c.isPrimary)
                    ? ` Primary: ${contacts.find((c) => c.isPrimary)!.name}.`
                    : ""
                }`
          }
          tone={contacts.length === 0 ? "warn" : "ok"}
        />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <StatusRow
          icon="map-pin"
          title={coords ? placeLabel ?? "Location ready" : "Waiting for location"}
          body={
            coords
              ? "Your live coordinates will be attached as a Google Maps link."
              : "We need your location to share where you are."
          }
          tone={coords ? "ok" : "warn"}
        />
      </View>

      <View
        style={[styles.tipCard, { backgroundColor: colors.secondary }]}
      >
        <MaterialCommunityIcons
          name="information-outline"
          size={18}
          color={colors.primary}
        />
        <Text style={[styles.tipText, { color: colors.secondaryForeground }]}>
          Adjust the hold duration in Settings to prevent accidental alerts.
        </Text>
      </View>

      <SosConfirmModal
        visible={open}
        onClose={() => setOpen(false)}
        onResend={onResend}
        contactsCount={contacts.length}
        locationLabel={placeLabel}
      />
    </ScrollView>
  );
}

function StatusRow({
  icon,
  title,
  body,
  tone,
}: {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  body: string;
  tone: "ok" | "warn";
}) {
  const colors = useColors();
  const bg = tone === "ok" ? colors.safeSoft : colors.moderateSoft;
  const fg = tone === "ok" ? colors.safe : colors.moderate;
  return (
    <View style={statusStyles.row}>
      <View style={[statusStyles.iconWrap, { backgroundColor: bg }]}>
        <Feather name={icon} size={16} color={fg} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[statusStyles.title, { color: colors.foreground }]}>
          {title}
        </Text>
        <Text style={[statusStyles.body, { color: colors.mutedForeground }]}>
          {body}
        </Text>
      </View>
    </View>
  );
}

const statusStyles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, paddingVertical: 12 },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  body: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 2,
  },
});

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 24,
    gap: 12,
  },
  eyebrow: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    marginTop: -2,
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 4,
  },
  buttonStage: {
    alignItems: "center",
    paddingVertical: 28,
  },
  statusCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 0,
  },
  tipCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    marginTop: 4,
  },
  tipText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    lineHeight: 19,
    flex: 1,
  },
});
