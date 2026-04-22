import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const HOLD_OPTIONS = [
  { ms: 1500, label: "1.5s" },
  { ms: 2000, label: "2s" },
  { ms: 3000, label: "3s" },
  { ms: 4000, label: "4s" },
];

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile, updateProfile, signOut, contacts, reviews } = useApp();
  const [name, setName] = useState(profile.name ?? "");
  const [savedHint, setSavedHint] = useState(false);
  const [safeWord, setSafeWord] = useState(profile.safeWord ?? "help me");
  const [safeWordSaved, setSafeWordSaved] = useState(false);

  const saveSafeWord = async () => {
    const trimmed = safeWord.trim();
    if (!trimmed) return;
    await updateProfile({ safeWord: trimmed });
    setSafeWordSaved(true);
    setTimeout(() => setSafeWordSaved(false), 1400);
  };

  const saveName = async () => {
    await updateProfile({ name: name.trim() || undefined });
    setSavedHint(true);
    setTimeout(() => setSavedHint(false), 1400);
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
            Platform.OS === "web" ? 84 + 16 : insets.bottom + 16,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.eyebrow, { color: colors.mutedForeground }]}>
        Profile
      </Text>
      <Text style={[styles.h1, { color: colors.foreground }]}>Settings</Text>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text
              style={[styles.statValue, { color: colors.foreground }]}
            >
              {contacts.length}
            </Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Contacts
            </Text>
          </View>
          <View
            style={[styles.statDivider, { backgroundColor: colors.border }]}
          />
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: colors.foreground }]}>
              {reviews.length}
            </Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Reviews
            </Text>
          </View>
        </View>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
        Display name
      </Text>
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            paddingVertical: 6,
          },
        ]}
      >
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Your first name (optional)"
          placeholderTextColor={colors.mutedForeground}
          style={[styles.input, { color: colors.foreground }]}
        />
      </View>
      <Pressable
        onPress={saveName}
        style={({ pressed }) => [
          styles.saveBtn,
          { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 },
        ]}
      >
        <Text style={styles.saveLabel}>
          {savedHint ? "Saved" : "Save name"}
        </Text>
      </Pressable>

      <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
        SOS hold duration
      </Text>
      <View style={styles.holdRow}>
        {HOLD_OPTIONS.map((o) => {
          const selected = profile.sosHoldDurationMs === o.ms;
          return (
            <Pressable
              key={o.ms}
              onPress={() => {
                if (Platform.OS !== "web") {
                  Haptics.selectionAsync().catch(() => {});
                }
                updateProfile({ sosHoldDurationMs: o.ms });
              }}
              style={({ pressed }) => [
                styles.holdBtn,
                {
                  backgroundColor: selected ? colors.primary : colors.card,
                  borderColor: selected ? colors.primary : colors.border,
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.holdLabel,
                  {
                    color: selected ? "#FFFFFF" : colors.foreground,
                  },
                ]}
              >
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[styles.helper, { color: colors.mutedForeground }]}>
        Longer holds prevent accidental alerts. Shorter holds get help faster.
      </Text>

      <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
        Privacy & SOS behavior
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <ToggleRow
          icon="users"
          title="Share SOS with the community"
          body="When you trigger SOS, people nearby see your alert in their Live Feed and can come help."
          value={profile.shareWithCommunity !== false}
          onChange={(v) => updateProfile({ shareWithCommunity: v })}
        />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <ToggleRow
          icon="mic"
          title="Auto-record audio during SOS"
          body="Records to your phone only. Useful as evidence after the fact."
          value={profile.recordAudioOnSos !== false}
          onChange={(v) => updateProfile({ recordAudioOnSos: v })}
        />
      </View>

      <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
        Voice-activated SOS
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <ToggleRow
          icon="mic"
          title="Listen for my safe word"
          body={
            Platform.OS === "web"
              ? "Your phone listens in the background. Saying the safe word triggers SOS automatically."
              : "Available in a custom build. In Expo Go preview, use the web version to test."
          }
          value={!!profile.voiceListenerEnabled}
          onChange={(v) => updateProfile({ voiceListenerEnabled: v })}
        />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={{ paddingVertical: 12, gap: 8 }}>
          <Text style={[rowStyles.title, { color: colors.foreground }]}>
            Safe word or phrase
          </Text>
          <Text style={[rowStyles.body, { color: colors.mutedForeground }]}>
            Pick something natural you'd say in trouble — e.g. "help me" or
            "code red".
          </Text>
          <View
            style={{
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              backgroundColor: colors.background,
              paddingHorizontal: 12,
              marginTop: 4,
            }}
          >
            <TextInput
              value={safeWord}
              onChangeText={setSafeWord}
              placeholder="help me"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="none"
              style={[styles.input, { color: colors.foreground }]}
            />
          </View>
          <Pressable
            onPress={saveSafeWord}
            style={({ pressed }) => [
              styles.saveBtn,
              {
                backgroundColor: colors.primary,
                opacity: pressed ? 0.9 : 1,
                marginTop: 4,
              },
            ]}
          >
            <Text style={styles.saveLabel}>
              {safeWordSaved ? "Safe word saved" : "Save safe word"}
            </Text>
          </Pressable>
        </View>
      </View>
      <Text style={[styles.helper, { color: colors.mutedForeground }]}>
        Your phone listens on-device. Audio is never uploaded.
      </Text>

      <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
        About
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Row
          icon="shield"
          title="Built for moments that matter"
          body="I'm Safe is a quiet companion. Hold the SOS button to share your live location with people you trust, instantly."
        />
        <Row
          icon="map-pin"
          title="Community safety reviews"
          body="See and share what an area feels like. Your reviews help other women decide their route home."
        />
        <Row
          icon="lock"
          title="Your data stays on your phone"
          body="Reviews and contacts are saved locally — no account needed, nothing shared without your tap."
        />
      </View>

      <Pressable
        onPress={async () => {
          await signOut();
          router.replace("/sign-in");
        }}
        style={({ pressed }) => [
          styles.logoutBtn,
          {
            borderColor: colors.unsafe,
            backgroundColor: colors.unsafeSoft,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Feather name="log-out" size={16} color={colors.unsafe} />
        <Text style={[styles.logoutLabel, { color: colors.unsafe }]}>
          Sign out
        </Text>
      </Pressable>

      <Text style={[styles.footer, { color: colors.mutedForeground }]}>
        I'm Safe · stay aware, stay together.
      </Text>
    </ScrollView>
  );
}

function ToggleRow({
  icon,
  title,
  body,
  value,
  onChange,
}: {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  body: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const colors = useColors();
  return (
    <View style={rowStyles.wrap}>
      <View style={[rowStyles.iconWrap, { backgroundColor: colors.secondary }]}>
        <Feather name={icon} size={16} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[rowStyles.title, { color: colors.foreground }]}>
          {title}
        </Text>
        <Text style={[rowStyles.body, { color: colors.mutedForeground }]}>
          {body}
        </Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

function Row({
  icon,
  title,
  body,
}: {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  body: string;
}) {
  const colors = useColors();
  return (
    <View style={rowStyles.wrap}>
      <View style={[rowStyles.iconWrap, { backgroundColor: colors.secondary }]}>
        <Feather name={icon} size={16} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[rowStyles.title, { color: colors.foreground }]}>
          {title}
        </Text>
        <Text style={[rowStyles.body, { color: colors.mutedForeground }]}>
          {body}
        </Text>
      </View>
    </View>
  );
}

const rowStyles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 12,
  },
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
  content: { paddingHorizontal: 20, gap: 14 },
  eyebrow: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  h1: { fontFamily: "Inter_700Bold", fontSize: 26, marginTop: -4 },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  statsRow: { flexDirection: "row", alignItems: "center" },
  stat: { flex: 1, alignItems: "center", gap: 4 },
  statValue: { fontFamily: "Inter_700Bold", fontSize: 24 },
  statLabel: { fontFamily: "Inter_500Medium", fontSize: 12 },
  statDivider: { width: 1, height: 36 },
  sectionTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginTop: 12,
  },
  input: {
    fontFamily: "Inter_500Medium",
    fontSize: 16,
    paddingVertical: 8,
  },
  saveBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  saveLabel: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 14,
  },
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: 4 },
  holdRow: { flexDirection: "row", gap: 8 },
  holdBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1.5,
  },
  holdLabel: { fontFamily: "Inter_700Bold", fontSize: 14 },
  helper: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    lineHeight: 17,
    marginTop: -2,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    marginTop: 12,
  },
  logoutLabel: {
    fontFamily: "Inter_700Bold",
    fontSize: 14,
  },
  footer: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 8,
  },
});
