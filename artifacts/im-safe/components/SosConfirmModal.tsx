import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import { Contact } from "@/lib/storage";

export type SosActions = {
  onResendSms: () => void;
  onCallPrimary: () => void;
  onWhatsAppPrimary: () => void;
  onSystemShare: () => void;
  onCopy: () => void;
  onCalmMode: () => void;
  onStopRecording?: () => void;
};

export function SosConfirmModal({
  visible,
  onClose,
  contacts,
  primaryContact,
  locationLabel,
  smsStatus,
  copied,
  recording,
  communityShared,
  actions,
}: {
  visible: boolean;
  onClose: () => void;
  contacts: Contact[];
  primaryContact: Contact | null;
  locationLabel: string | null;
  smsStatus: "sent" | "cancelled" | "unavailable" | "unknown";
  copied: boolean;
  recording?: boolean;
  communityShared?: boolean;
  actions: SosActions;
}) {
  const colors = useColors();

  const smsHeadline =
    smsStatus === "sent"
      ? "Message sent"
      : smsStatus === "cancelled"
        ? "Message cancelled — try again"
        : smsStatus === "unavailable"
          ? "SMS not available on this device"
          : contacts.length > 0
            ? `Message ready for ${contacts.length} contact${contacts.length === 1 ? "" : "s"}`
            : "Add contacts to alert your circle";

  const smsBody =
    smsStatus === "sent"
      ? "Your live location has been delivered."
      : smsStatus === "cancelled"
        ? "Tap Resend below to try again."
        : smsStatus === "unavailable"
          ? "Use one of the channels below to broadcast your alert."
          : "Tap Send in your messaging app to deliver to everyone at once.";

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={[styles.wrap, { backgroundColor: colors.overlay }]}>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <View style={[styles.iconWrap, { backgroundColor: colors.sos }]}>
                <MaterialCommunityIcons
                  name="shield-check"
                  size={32}
                  color="#FFFFFF"
                />
              </View>
              <Text style={[styles.title, { color: colors.foreground }]}>
                Alert in motion
              </Text>
              <Text style={[styles.body, { color: colors.mutedForeground }]}>
                Reach your trusted circle through every available channel.
              </Text>
            </View>

            {locationLabel ? (
              <View style={[styles.locRow, { backgroundColor: colors.muted }]}>
                <Feather name="map-pin" size={14} color={colors.primary} />
                <Text
                  style={[styles.locText, { color: colors.foreground }]}
                  numberOfLines={1}
                >
                  {locationLabel}
                </Text>
              </View>
            ) : null}

            <ChannelCard
              icon="message-square"
              tone={smsStatus === "sent" ? "ok" : "primary"}
              title={smsHeadline}
              body={smsBody}
              actionLabel={smsStatus === "sent" ? "Resend" : "Send again"}
              onPress={actions.onResendSms}
              disabled={contacts.length === 0}
            />

            <ChannelCard
              icon="phone-call"
              tone="sos"
              title={
                primaryContact
                  ? `Call ${primaryContact.name}`
                  : "Add a primary contact to enable calling"
              }
              body={
                primaryContact
                  ? `Auto-dial ${primaryContact.phone}.`
                  : "Star a contact in the Contacts tab to make them primary."
              }
              actionLabel="Call now"
              onPress={actions.onCallPrimary}
              disabled={!primaryContact}
            />

            <ChannelCard
              icon="message-circle"
              tone="ok"
              title={
                primaryContact
                  ? `WhatsApp ${primaryContact.name}`
                  : "WhatsApp share"
              }
              body="Open WhatsApp pre-filled with your live location."
              actionLabel="Open WhatsApp"
              onPress={actions.onWhatsAppPrimary}
              disabled={!primaryContact}
            />

            <ChannelCard
              icon="share-2"
              tone="primary"
              title="Share to any app"
              body="Use the system share sheet for Telegram, Signal, email, and more."
              actionLabel="Open share"
              onPress={actions.onSystemShare}
            />

            {recording ? (
              <ChannelCard
                icon="mic"
                tone="sos"
                title="Audio recording in progress"
                body="Saving evidence locally on your phone. Stops automatically when you're safe."
                actionLabel="Stop recording"
                onPress={actions.onStopRecording ?? (() => {})}
                disabled={!actions.onStopRecording}
              />
            ) : null}

            {communityShared ? (
              <View
                style={[
                  styles.locRow,
                  { backgroundColor: colors.unsafeSoft, marginTop: 10 },
                ]}
              >
                <Feather name="users" size={14} color={colors.sos} />
                <Text
                  style={[styles.locText, { color: colors.sos }]}
                  numberOfLines={2}
                >
                  Nearby members of the community can now see your alert in
                  their feed.
                </Text>
              </View>
            ) : null}

            <ChannelCard
              icon="heart"
              tone="primary"
              title="Calm Mode"
              body="Step-by-step guidance: breathing, what to do next, and how to stay safe while help arrives."
              actionLabel="Open Calm Mode"
              onPress={actions.onCalmMode}
            />

            <Pressable
              onPress={actions.onCopy}
              style={({ pressed }) => [
                styles.copyRow,
                {
                  backgroundColor: colors.muted,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Feather
                name={copied ? "check" : "copy"}
                size={15}
                color={copied ? colors.safe : colors.foreground}
              />
              <Text
                style={[
                  styles.copyLabel,
                  { color: copied ? colors.safe : colors.foreground },
                ]}
              >
                {copied ? "Alert copied to clipboard" : "Copy alert text"}
              </Text>
            </Pressable>

            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.done,
                { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 },
              ]}
            >
              <Text style={styles.doneLabel}>Done</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function ChannelCard({
  icon,
  tone,
  title,
  body,
  actionLabel,
  onPress,
  disabled,
}: {
  icon: keyof typeof Feather.glyphMap;
  tone: "ok" | "warn" | "sos" | "primary";
  title: string;
  body: string;
  actionLabel: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const colors = useColors();
  const palette = {
    ok: { bg: colors.safeSoft, fg: colors.safe },
    warn: { bg: colors.moderateSoft, fg: colors.moderate },
    sos: { bg: colors.unsafeSoft, fg: colors.sos },
    primary: { bg: colors.secondary, fg: colors.primary },
  }[tone];
  return (
    <View
      style={[
        cardStyles.wrap,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: disabled ? 0.6 : 1,
        },
      ]}
    >
      <View style={[cardStyles.iconWrap, { backgroundColor: palette.bg }]}>
        <Feather name={icon} size={16} color={palette.fg} />
      </View>
      <View style={cardStyles.body}>
        <Text style={[cardStyles.title, { color: colors.foreground }]}>
          {title}
        </Text>
        <Text style={[cardStyles.text, { color: colors.mutedForeground }]}>
          {body}
        </Text>
        <Pressable
          onPress={onPress}
          disabled={disabled}
          style={({ pressed }) => [
            cardStyles.action,
            {
              backgroundColor: palette.fg,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text style={cardStyles.actionLabel}>{actionLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const cardStyles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 10,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { flex: 1, gap: 4 },
  title: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  text: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 17 },
  action: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    marginTop: 6,
  },
  actionLabel: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    letterSpacing: 0.3,
  },
});

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    maxHeight: "90%",
    borderRadius: 28,
    padding: 20,
  },
  header: { alignItems: "center", gap: 8, paddingBottom: 4 },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  title: { fontFamily: "Inter_700Bold", fontSize: 22, textAlign: "center" },
  body: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  locRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 4,
    maxWidth: "90%",
  },
  locText: { fontFamily: "Inter_500Medium", fontSize: 13, flexShrink: 1 },
  copyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 12,
  },
  copyLabel: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  done: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 12,
  },
  doneLabel: { color: "#FFFFFF", fontFamily: "Inter_700Bold", fontSize: 15 },
});
