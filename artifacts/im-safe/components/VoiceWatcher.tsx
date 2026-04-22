import { router } from "expo-router";
import React, { useEffect, useRef } from "react";
import { Platform } from "react-native";
import { useApp } from "@/context/AppContext";
import { useSosFlow } from "@/hooks/useSosFlow";
import { createVoiceListener, type VoiceListener } from "@/lib/voice";

/**
 * Mounted once at the app root. When the user enables voice listening
 * and sets a safe word in Settings, this hook listens to the mic
 * continuously and triggers the full SOS flow when the safe word is heard.
 */
export function VoiceWatcher() {
  const { profile, hydrated } = useApp();
  const { trigger } = useSosFlow();
  const listenerRef = useRef<VoiceListener | null>(null);
  const lastFireRef = useRef(0);

  const enabled = !!profile.voiceListenerEnabled;
  const safeWord = profile.safeWord?.trim() || "help me";

  useEffect(() => {
    if (!hydrated) return;
    if (!enabled) {
      listenerRef.current?.stop();
      listenerRef.current = null;
      return;
    }

    const listener = createVoiceListener({
      safeWord,
      onMatch: async () => {
        // Throttle so a long utterance doesn't fire repeatedly.
        const now = Date.now();
        if (now - lastFireRef.current < 12000) return;
        lastFireRef.current = now;

        const result = await trigger("voice");
        if (result.ok) {
          if (Platform.OS === "web") {
            try {
              router.push("/sos");
            } catch {
              // ignore — already on sos
            }
          }
        }
      },
    });

    listenerRef.current = listener;
    void listener.start();

    return () => {
      listener.stop();
      listenerRef.current = null;
    };
  }, [enabled, safeWord, hydrated, trigger]);

  return null;
}
