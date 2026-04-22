import { useCallback, useRef } from "react";
import { Platform } from "react-native";
import * as Haptics from "expo-haptics";
import { useApp } from "@/context/AppContext";
import { useLocation } from "@/context/LocationContext";
import { startSosRecording, type RecordingHandle } from "@/lib/audio";
import { broadcastSos, buildSosPayload } from "@/lib/sos";

export type SosFlowResult = {
  ok: boolean;
  reason?: "no-location";
  sms?: "sent" | "cancelled" | "unavailable" | "unknown";
  copied?: boolean;
};

export function useSosFlow() {
  const { contacts, profile, broadcastCommunityAlert } = useApp();
  const { coords, refresh } = useLocation();
  const recRef = useRef<RecordingHandle | null>(null);

  const trigger = useCallback(
    async (source: "manual" | "voice" = "manual"): Promise<SosFlowResult> => {
      const c = (await refresh()) ?? coords;
      if (!c) return { ok: false, reason: "no-location" };

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
          () => {},
        );
      }

      const payload = buildSosPayload(contacts, c, profile.name);

      if (profile.recordAudioOnSos !== false && !recRef.current) {
        void (async () => {
          const handle = await startSosRecording();
          if (handle) recRef.current = handle;
        })();
      }

      if (profile.shareWithCommunity !== false) {
        void broadcastCommunityAlert(c, payload.message);
      }

      // For voice-triggered alerts on web, skip the SMS app picker
      // (it would require a user gesture anyway). Just copy + community.
      if (source === "voice" && Platform.OS === "web") {
        return { ok: true, sms: "unavailable", copied: false };
      }

      const result = await broadcastSos(payload);
      return { ok: true, sms: result.sms, copied: result.clipboard };
    },
    [contacts, profile, coords, refresh, broadcastCommunityAlert],
  );

  const stopRecording = useCallback(async () => {
    if (!recRef.current) return;
    await recRef.current.stop();
    recRef.current = null;
  }, []);

  const isRecording = useCallback(() => !!recRef.current, []);

  return { trigger, stopRecording, isRecording, recordingHandleRef: recRef };
}
