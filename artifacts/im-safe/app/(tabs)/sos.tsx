import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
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
import { startSosRecording, type RecordingHandle } from "@/lib/audio";
import {
  broadcastSos,
  buildSosPayload,
  callContact,
  copyAlert,
  shareViaSystem,
  shareViaWhatsApp,
} from "@/lib/sos";

export default function SosScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { contacts, profile, broadcastCommunityAlert } = useApp();
  const { coords, refresh, placeLabel } = useLocation();
  const [open, setOpen] = useState(false);
  const [smsStatus, setSmsStatus] = useState<
    "sent" | "cancelled" | "unavailable" | "unknown"
  >("unknown");
  const [copied, setCopied] = useState(false);
  const [recording, setRecording] = useState(false);
  const recRef = useRef<RecordingHandle | null>(null);
  const [communityShared, setCommunityShared] = useState(false);

  const primary = useMemo(
    () => contacts.find((c) => c.isPrimary) ?? contacts[0] ?? null,
    [contacts],
  );

  const currentPayload = async () => {
    const c = (await refresh()) ?? coords;
    if (!c) return null;
    return buildSosPayload(contacts, c, profile.name);
  };

  const onTrigger = async () => {
    const c = (await refresh()) ?? coords;
    if (!c) return;
    const payload = buildSosPayload(contacts, c, profile.name);

    // Kick off audio recording in parallel (best-effort)
    if (profile.recordAudioOnSos !== false && !recRef.current) {
      void (async () => {
        const handle = await startSosRecording();
        if (handle) {
          recRef.current = handle;
          setRecording(true);
        }
      })();
    }

    // Broadcast to community feed in parallel (best-effort)
    if (profile.shareWithCommunity !== false) {
      void broadcastCommunityAlert(c, payload.message).then(() =>
        setCommunityShared(true),
      );
    }

    const result = await broadcastSos(payload);
    setSmsStatus(result.sms);
    setCopied(result.clipboard);
    setOpen(true);
  };

  const onStopRecording = async () => {
    if (!recRef.current) return;
    await recRef.current.stop();
    recRef.current = null;
    setRecording(false);
  };

  const onOpenCalmMode = () => {
    setOpen(false);
    router.push("/calm");
  };

  const onResendSms = async () => {
    const payload = await currentPayload();
    if (!payload) return;
    const result = await broadcastSos(payload);
    setSmsStatus(result.sms);
    setCopied(result.clipboard);
  };

  const onCallPrimary = async () => {
    if (!primary) return;
    await callContact(primary.phone);
  };

  const onWhatsAppPrimary = async () => {
    if (!primary) return;
    const payload = await currentPayload();
    if (!payload) return;
    await shareViaWhatsApp(primary.phone, payload.message);
  };

  const onSystemShare = async () => {
    const payload = await currentPayload();
    if (!payload) return;
    await shareViaSystem(payload.message);
  };

  const onCopy = async () => {
    const payload = await currentPayload();
    if (!payload) return;
    const ok = await copyAlert(payload.message);
    setCopied(ok);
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
        Press and hold to broadcast your live location to every trusted contact
        through SMS, WhatsApp, calls, and any app on your phone.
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
              : `Everyone in your circle gets the same SMS in one go.${
                  primary ? ` Primary: ${primary.name}.` : ""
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
              ? "Your live coordinates ride along as a Google Maps link."
              : "We need your location to share where you are."
          }
          tone={coords ? "ok" : "warn"}
        />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <StatusRow
          icon="radio"
          title="Multi-channel broadcast"
          body="SMS to all contacts at once · auto-dial primary · WhatsApp · share to any app · auto-copied to clipboard."
          tone="ok"
        />
      </View>

      <View style={[styles.tipCard, { backgroundColor: colors.secondary }]}>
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
        contacts={contacts}
        primaryContact={primary}
        locationLabel={placeLabel}
        smsStatus={smsStatus}
        copied={copied}
        recording={recording}
        communityShared={communityShared}
        actions={{
          onResendSms,
          onCallPrimary,
          onWhatsAppPrimary,
          onSystemShare,
          onCopy,
          onCalmMode: onOpenCalmMode,
          onStopRecording: recording ? onStopRecording : undefined,
        }}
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
  content: { paddingHorizontal: 24, gap: 12 },
  eyebrow: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  title: { fontFamily: "Inter_700Bold", fontSize: 28, marginTop: -2 },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 4,
  },
  buttonStage: { alignItems: "center", paddingVertical: 28 },
  statusCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  divider: { height: StyleSheet.hairlineWidth },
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
