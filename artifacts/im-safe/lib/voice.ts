import { Platform } from "react-native";

export type VoiceListenerStatus = "idle" | "listening" | "denied" | "unsupported" | "error";

export type VoiceListener = {
  start: () => Promise<void>;
  stop: () => void;
  isSupported: boolean;
};

type Options = {
  safeWord: string;
  onMatch: (transcript: string) => void;
  onStatus?: (status: VoiceListenerStatus) => void;
  onTranscript?: (transcript: string) => void;
};

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function transcriptMatchesSafeWord(
  transcript: string,
  safeWord: string,
): boolean {
  const t = normalize(transcript);
  const w = normalize(safeWord);
  if (!t || !w) return false;
  return t.includes(w);
}

export function createVoiceListener(opts: Options): VoiceListener {
  if (Platform.OS === "web") {
    return createWebListener(opts);
  }
  return createNativeListener(opts);
}

function createWebListener(opts: Options): VoiceListener {
  const w = typeof window !== "undefined" ? (window as any) : undefined;
  const Ctor = w?.SpeechRecognition || w?.webkitSpeechRecognition;
  if (!Ctor) {
    return {
      isSupported: false,
      start: async () => opts.onStatus?.("unsupported"),
      stop: () => {},
    };
  }

  let rec: any = null;
  let stopped = true;
  let restartTimer: ReturnType<typeof setTimeout> | null = null;
  let lastMatchAt = 0;

  const startInternal = () => {
    try {
      rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";

      rec.onresult = (event: any) => {
        let combined = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0]?.transcript ?? "";
          combined += " " + transcript;
        }
        const text = combined.trim();
        if (text) opts.onTranscript?.(text);
        if (transcriptMatchesSafeWord(text, opts.safeWord)) {
          const now = Date.now();
          if (now - lastMatchAt > 8000) {
            lastMatchAt = now;
            opts.onMatch(text);
          }
        }
      };

      rec.onerror = (e: any) => {
        if (e?.error === "not-allowed" || e?.error === "service-not-allowed") {
          stopped = true;
          opts.onStatus?.("denied");
          return;
        }
        // 'no-speech', 'audio-capture', 'aborted' → just restart
      };

      rec.onend = () => {
        if (stopped) return;
        // Browsers stop recognition after a while; auto-restart.
        if (restartTimer) clearTimeout(restartTimer);
        restartTimer = setTimeout(() => {
          if (!stopped) {
            try {
              rec.start();
            } catch {
              // already started — ignore
            }
          }
        }, 400);
      };

      rec.start();
      opts.onStatus?.("listening");
    } catch {
      opts.onStatus?.("error");
    }
  };

  return {
    isSupported: true,
    start: async () => {
      stopped = false;
      // Request mic permission up front so the UI can react.
      try {
        if (navigator?.mediaDevices?.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          // immediately stop the stream — recognition opens its own
          stream.getTracks().forEach((t) => t.stop());
        }
      } catch {
        opts.onStatus?.("denied");
        stopped = true;
        return;
      }
      startInternal();
    },
    stop: () => {
      stopped = true;
      if (restartTimer) {
        clearTimeout(restartTimer);
        restartTimer = null;
      }
      try {
        rec?.stop();
      } catch {
        // ignore
      }
      rec = null;
      opts.onStatus?.("idle");
    },
  };
}

function createNativeListener(opts: Options): VoiceListener {
  // Continuous on-device speech recognition on native requires a custom
  // dev build (e.g. expo-speech-recognition or @react-native-voice/voice).
  // In Expo Go the modules are unavailable, so we fail gracefully.
  return {
    isSupported: false,
    start: async () => opts.onStatus?.("unsupported"),
    stop: () => {},
  };
}
