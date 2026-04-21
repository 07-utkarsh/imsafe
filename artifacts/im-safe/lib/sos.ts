import * as Clipboard from "expo-clipboard";
import * as SMS from "expo-sms";
import { Linking, Platform, Share } from "react-native";
import { Contact } from "./storage";

export type SosChannelResult = {
  sms: "sent" | "cancelled" | "unavailable" | "unknown";
  clipboard: boolean;
};

export type SosPayload = {
  message: string;
  mapsUrl: string;
  recipients: string[];
};

export function buildSosPayload(
  contacts: Contact[],
  coords: { lat: number; lng: number },
  senderName?: string,
): SosPayload {
  const mapsUrl = `https://maps.google.com/?q=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`;
  const greeting = senderName ? `${senderName} here. ` : "";
  const message = `${greeting}I need help. This is my live location: ${mapsUrl}`;
  const recipients = contacts.map((c) => c.phone).filter(Boolean);
  return { message, mapsUrl, recipients };
}

export async function broadcastSos(
  payload: SosPayload,
): Promise<SosChannelResult> {
  const result: SosChannelResult = {
    sms: "unknown",
    clipboard: false,
  };

  try {
    await Clipboard.setStringAsync(payload.message);
    result.clipboard = true;
  } catch {
    // ignore
  }

  if (Platform.OS === "web") {
    try {
      const sms = `sms:${payload.recipients.join(",")}?body=${encodeURIComponent(payload.message)}`;
      window.open(sms, "_blank");
      result.sms = "unknown";
    } catch {
      result.sms = "unavailable";
    }
    return result;
  }

  try {
    const available = await SMS.isAvailableAsync();
    if (!available) {
      const join = Platform.OS === "ios" ? "&" : "?";
      const url = `sms:${payload.recipients.join(",")}${join}body=${encodeURIComponent(payload.message)}`;
      await Linking.openURL(url);
      result.sms = "unknown";
      return result;
    }
    const { result: smsResult } = await SMS.sendSMSAsync(
      payload.recipients,
      payload.message,
    );
    if (smsResult === "sent") result.sms = "sent";
    else if (smsResult === "cancelled") result.sms = "cancelled";
    else result.sms = "unknown";
  } catch {
    result.sms = "unavailable";
  }

  return result;
}

export async function callContact(phone: string): Promise<void> {
  const url = `tel:${phone.replace(/\s+/g, "")}`;
  if (Platform.OS === "web") {
    try {
      window.open(url, "_self");
    } catch {
      // ignore
    }
    return;
  }
  await Linking.openURL(url);
}

export async function shareViaWhatsApp(
  phone: string,
  message: string,
): Promise<boolean> {
  const cleaned = phone.replace(/[^\d+]/g, "");
  const url = `whatsapp://send?phone=${cleaned}&text=${encodeURIComponent(message)}`;
  const webFallback = `https://wa.me/${cleaned.replace(/^\+/, "")}?text=${encodeURIComponent(message)}`;
  try {
    if (Platform.OS === "web") {
      window.open(webFallback, "_blank");
      return true;
    }
    const can = await Linking.canOpenURL(url);
    if (can) {
      await Linking.openURL(url);
      return true;
    }
    await Linking.openURL(webFallback);
    return true;
  } catch {
    return false;
  }
}

export async function shareViaSystem(message: string): Promise<boolean> {
  try {
    if (Platform.OS === "web") {
      const nav = navigator as Navigator & {
        share?: (data: { text: string }) => Promise<void>;
      };
      if (nav.share) {
        await nav.share({ text: message });
        return true;
      }
      await Clipboard.setStringAsync(message);
      return false;
    }
    await Share.share({ message });
    return true;
  } catch {
    return false;
  }
}

export async function copyAlert(message: string): Promise<boolean> {
  try {
    await Clipboard.setStringAsync(message);
    return true;
  } catch {
    return false;
  }
}
