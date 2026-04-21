import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { Contact } from "@/lib/storage";

export default function ContactsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { contacts, addContact, updateContact, removeContact, setPrimaryContact } =
    useApp();
  const [editing, setEditing] = useState<Contact | null>(null);
  const [creating, setCreating] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
  };

  const openEdit = (c: Contact) => {
    setEditing(c);
    setCreating(true);
  };

  const onDelete = (c: Contact) => {
    if (Platform.OS === "web") {
      removeContact(c.id);
      return;
    }
    Alert.alert(
      "Remove contact",
      `Stop reaching ${c.name} during emergencies?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => removeContact(c.id),
        },
      ],
    );
  };

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: colors.background,
          paddingTop:
            Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top + 8,
          paddingBottom:
            Platform.OS === "web" ? 84 + 16 : insets.bottom + 16,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.eyebrow, { color: colors.mutedForeground }]}>
            Trusted circle
          </Text>
          <Text style={[styles.title, { color: colors.foreground }]}>
            Emergency contacts
          </Text>
        </View>
        <Pressable
          onPress={openCreate}
          style={({ pressed }) => [
            styles.addBtn,
            { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Feather name="plus" size={18} color="#FFFFFF" />
        </Pressable>
      </View>

      <FlatList
        data={contacts}
        keyExtractor={(c) => c.id}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => (
          <View
            style={[
              styles.row,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.avatar,
                {
                  backgroundColor: item.isPrimary
                    ? colors.primary
                    : colors.secondary,
                },
              ]}
            >
              <Text
                style={{
                  color: item.isPrimary ? "#FFFFFF" : colors.primary,
                  fontFamily: "Inter_700Bold",
                  fontSize: 16,
                }}
              >
                {item.name.slice(0, 1).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.nameRow}>
                <Text
                  style={[styles.name, { color: colors.foreground }]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                {item.isPrimary ? (
                  <View
                    style={[
                      styles.primaryPill,
                      { backgroundColor: colors.secondary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.primaryPillText,
                        { color: colors.primary },
                      ]}
                    >
                      Primary
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                style={[styles.phone, { color: colors.mutedForeground }]}
              >
                {item.phone}
              </Text>
            </View>
            <View style={styles.actions}>
              {!item.isPrimary ? (
                <Pressable
                  onPress={() => {
                    if (Platform.OS !== "web") {
                      Haptics.selectionAsync().catch(() => {});
                    }
                    setPrimaryContact(item.id);
                  }}
                  style={({ pressed }) => [
                    styles.iconAction,
                    {
                      backgroundColor: colors.muted,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <Feather name="star" size={15} color={colors.primary} />
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => openEdit(item)}
                style={({ pressed }) => [
                  styles.iconAction,
                  {
                    backgroundColor: colors.muted,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Feather name="edit-2" size={15} color={colors.foreground} />
              </Pressable>
              <Pressable
                onPress={() => onDelete(item)}
                style={({ pressed }) => [
                  styles.iconAction,
                  {
                    backgroundColor: colors.unsafeSoft,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Feather name="trash-2" size={15} color={colors.unsafe} />
              </Pressable>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View
              style={[styles.emptyIcon, { backgroundColor: colors.secondary }]}
            >
              <Feather name="users" size={28} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              Add a trusted contact
            </Text>
            <Text style={[styles.emptyBody, { color: colors.mutedForeground }]}>
              When you trigger SOS, we'll prepare a message to everyone in your
              circle with your live location.
            </Text>
            <Pressable
              onPress={openCreate}
              style={({ pressed }) => [
                styles.emptyCta,
                { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 },
              ]}
            >
              <Feather name="plus" size={16} color="#FFFFFF" />
              <Text style={styles.emptyCtaLabel}>Add first contact</Text>
            </Pressable>
          </View>
        }
      />

      <ContactEditor
        visible={creating}
        initial={editing}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        onSave={async (name, phone) => {
          if (editing) {
            await updateContact({ ...editing, name, phone });
          } else {
            await addContact({ name, phone });
          }
        }}
      />
    </View>
  );
}

function ContactEditor({
  visible,
  initial,
  onClose,
  onSave,
}: {
  visible: boolean;
  initial: Contact | null;
  onClose: () => void;
  onSave: (name: string, phone: string) => Promise<void>;
}) {
  const colors = useColors();
  const [name, setName] = useState(initial?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");

  React.useEffect(() => {
    setName(initial?.name ?? "");
    setPhone(initial?.phone ?? "");
  }, [initial, visible]);

  const canSave = name.trim().length > 0 && phone.trim().length >= 5;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.modalWrap, { backgroundColor: colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>
                {initial ? "Edit contact" : "New contact"}
              </Text>
              <Pressable
                onPress={onClose}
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
            <Text style={[styles.label, { color: colors.mutedForeground }]}>
              Name
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g., Mom"
              placeholderTextColor={colors.mutedForeground}
              style={[
                styles.input,
                {
                  color: colors.foreground,
                  backgroundColor: colors.muted,
                  borderColor: colors.border,
                },
              ]}
            />
            <Text style={[styles.label, { color: colors.mutedForeground }]}>
              Phone number
            </Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="+1 555 123 4567"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="phone-pad"
              style={[
                styles.input,
                {
                  color: colors.foreground,
                  backgroundColor: colors.muted,
                  borderColor: colors.border,
                },
              ]}
            />
            <Pressable
              onPress={async () => {
                if (!canSave) return;
                await onSave(name.trim(), phone.trim());
                onClose();
              }}
              disabled={!canSave}
              style={({ pressed }) => [
                styles.saveBtn,
                {
                  backgroundColor: canSave ? colors.primary : colors.muted,
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.saveLabel,
                  {
                    color: canSave ? "#FFFFFF" : colors.mutedForeground,
                  },
                ]}
              >
                {initial ? "Save changes" : "Add contact"}
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingTop: 8,
    paddingBottom: 16,
    gap: 12,
  },
  eyebrow: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 26,
    marginTop: 4,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: { paddingBottom: 24 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  name: { fontFamily: "Inter_700Bold", fontSize: 15 },
  phone: { fontFamily: "Inter_500Medium", fontSize: 13, marginTop: 2 },
  primaryPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  primaryPillText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 10,
    letterSpacing: 0.4,
  },
  actions: { flexDirection: "row", gap: 6 },
  iconAction: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    alignItems: "center",
    paddingTop: 60,
    gap: 12,
  },
  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 18 },
  emptyBody: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    maxWidth: 300,
  },
  emptyCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    marginTop: 8,
  },
  emptyCtaLabel: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 14,
  },
  modalWrap: { flex: 1, justifyContent: "flex-end" },
  modalCard: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    paddingBottom: 34,
    gap: 8,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  modalTitle: { fontFamily: "Inter_700Bold", fontSize: 20 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginTop: 8,
  },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    fontFamily: "Inter_500Medium",
    fontSize: 15,
    marginTop: 6,
  },
  saveBtn: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 18,
  },
  saveLabel: { fontFamily: "Inter_700Bold", fontSize: 15 },
});
