import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import { Rating } from "@/lib/storage";

const RATINGS: { key: Rating; label: string; icon: keyof typeof Feather.glyphMap }[] = [
  { key: "safe", label: "Safe", icon: "shield" },
  { key: "moderate", label: "Moderate", icon: "alert-circle" },
  { key: "unsafe", label: "Unsafe", icon: "alert-triangle" },
];

export function SubmitReviewSheet({
  visible,
  onClose,
  onSubmit,
  placeLabel,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (rating: Rating, comment: string) => Promise<void>;
  placeLabel: string | null;
}) {
  const colors = useColors();
  const [rating, setRating] = useState<Rating | null>(null);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setRating(null);
    setComment("");
    setSubmitting(false);
  };

  const close = () => {
    reset();
    onClose();
  };

  const submit = async () => {
    if (!rating || comment.trim().length === 0) return;
    setSubmitting(true);
    try {
      await onSubmit(rating, comment.trim());
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
          () => {},
        );
      }
      reset();
      onClose();
    } catch {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={close}
    >
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.kav}
        >
          <View style={[styles.sheet, { backgroundColor: colors.card }]}>
            <View style={styles.headerRow}>
              <View>
                <Text style={[styles.title, { color: colors.foreground }]}>
                  Share what you feel
                </Text>
                <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
                  {placeLabel ?? "Your current location"}
                </Text>
              </View>
              <Pressable
                onPress={close}
                hitSlop={12}
                style={({ pressed }) => [
                  styles.closeBtn,
                  {
                    backgroundColor: colors.muted,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Feather name="x" size={18} color={colors.foreground} />
              </Pressable>
            </View>

            <View style={styles.ratings}>
              {RATINGS.map((r) => {
                const selected = rating === r.key;
                const accent =
                  r.key === "safe"
                    ? colors.safe
                    : r.key === "moderate"
                      ? colors.moderate
                      : colors.unsafe;
                const soft =
                  r.key === "safe"
                    ? colors.safeSoft
                    : r.key === "moderate"
                      ? colors.moderateSoft
                      : colors.unsafeSoft;
                return (
                  <Pressable
                    key={r.key}
                    onPress={() => {
                      setRating(r.key);
                      if (Platform.OS !== "web") {
                        Haptics.selectionAsync().catch(() => {});
                      }
                    }}
                    style={({ pressed }) => [
                      styles.ratingPill,
                      {
                        backgroundColor: selected ? accent : soft,
                        borderColor: selected ? accent : "transparent",
                        transform: [{ scale: pressed ? 0.97 : 1 }],
                      },
                    ]}
                  >
                    <Feather
                      name={r.icon}
                      size={18}
                      color={selected ? "#FFFFFF" : accent}
                    />
                    <Text
                      style={[
                        styles.ratingLabel,
                        { color: selected ? "#FFFFFF" : accent },
                      ]}
                    >
                      {r.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="What did you experience here? (e.g., well-lit, quiet, unsafe corner)"
              placeholderTextColor={colors.mutedForeground}
              multiline
              maxLength={280}
              style={[
                styles.input,
                {
                  color: colors.foreground,
                  backgroundColor: colors.muted,
                  borderColor: colors.border,
                },
              ]}
            />
            <Text style={[styles.counter, { color: colors.mutedForeground }]}>
              {comment.length}/280
            </Text>

            <Pressable
              onPress={submit}
              disabled={!rating || comment.trim().length === 0 || submitting}
              style={({ pressed }) => [
                styles.submit,
                {
                  backgroundColor:
                    !rating || comment.trim().length === 0
                      ? colors.muted
                      : colors.primary,
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text
                  style={[
                    styles.submitLabel,
                    {
                      color:
                        !rating || comment.trim().length === 0
                          ? colors.mutedForeground
                          : "#FFFFFF",
                    },
                  ]}
                >
                  Post review
                </Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  kav: {
    width: "100%",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    paddingBottom: 34,
    gap: 16,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 20,
  },
  subtitle: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  ratings: {
    flexDirection: "row",
    gap: 8,
  },
  ratingPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  ratingLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
  input: {
    minHeight: 110,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    textAlignVertical: "top",
  },
  counter: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    textAlign: "right",
    marginTop: -8,
  },
  submit: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  submitLabel: {
    fontFamily: "Inter_700Bold",
    fontSize: 15,
    letterSpacing: 0.3,
  },
});
