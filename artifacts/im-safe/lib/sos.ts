import * as SMS from "expo-sms";
import { Linking, Platform } from "react-native";
import { Contact } from "./storage";

export type SosResult = "sent" | "cancelled" | "unknown";

export async function triggerSos(
  contacts: Contact[],
  coords: { lat: number; lng: number },
  senderName?: string,
): Promise<SosResult> {
  const url = `https://maps.google.com/?q=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`;
  const greeting = senderName ? `${senderName} here. ` : "";
  const body = `${greeting}I need help. This is my live location: ${url}`;
  const recipients = contacts.map((c) => c.phone).filter(Boolean);

  if (Platform.OS === "web") {
    const sms = `sms:${recipients.join(",")}?body=${encodeURIComponent(body)}`;
    try {
      window.open(sms, "_blank");
    } catch {
      // ignore
    }
    return "unknown";
  }

  const available = await SMS.isAvailableAsync();
  if (available) {
    const { result } = await SMS.sendSMSAsync(recipients, body);
    if (result === "sent") return "sent";
    if (result === "cancelled") return "cancelled";
    return "unknown";
  }
  // Fallback: open native SMS scheme
  const join = Platform.OS === "ios" ? "&" : "?";
  const url2 = `sms:${recipients.join(",")}${join}body=${encodeURIComponent(body)}`;
  await Linking.openURL(url2);
  return "unknown";
}
