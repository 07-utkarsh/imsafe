import { Platform } from "react-native";

export type RecordingHandle = {
  stop: () => Promise<{ uri: string | null; durationMs: number }>;
  startedAt: number;
};

export async function startSosRecording(): Promise<RecordingHandle | null> {
  if (Platform.OS === "web") {
    return startWebRecording();
  }
  return startNativeRecording();
}

async function startNativeRecording(): Promise<RecordingHandle | null> {
  try {
    const audio = await import("expo-audio");
    const perm = await audio.requestRecordingPermissionsAsync();
    if (!perm.granted) return null;
    await audio.setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
    });
    const recorder = new audio.AudioRecorder(
      audio.RecordingPresets.HIGH_QUALITY,
    );
    await recorder.prepareToRecordAsync();
    recorder.record();
    const startedAt = Date.now();
    return {
      startedAt,
      stop: async () => {
        try {
          await recorder.stop();
          const uri = recorder.uri ?? null;
          return { uri, durationMs: Date.now() - startedAt };
        } catch {
          return { uri: null, durationMs: Date.now() - startedAt };
        }
      },
    };
  } catch {
    return null;
  }
}

async function startWebRecording(): Promise<RecordingHandle | null> {
  try {
    if (typeof navigator === "undefined" || !navigator.mediaDevices) return null;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const Rec = (globalThis as { MediaRecorder?: typeof MediaRecorder })
      .MediaRecorder;
    if (!Rec) {
      stream.getTracks().forEach((t) => t.stop());
      return null;
    }
    const chunks: Blob[] = [];
    const recorder = new Rec(stream);
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    recorder.start();
    const startedAt = Date.now();
    return {
      startedAt,
      stop: () =>
        new Promise((resolve) => {
          recorder.onstop = () => {
            try {
              const blob = new Blob(chunks, { type: chunks[0]?.type ?? "audio/webm" });
              const uri = URL.createObjectURL(blob);
              stream.getTracks().forEach((t) => t.stop());
              resolve({ uri, durationMs: Date.now() - startedAt });
            } catch {
              stream.getTracks().forEach((t) => t.stop());
              resolve({ uri: null, durationMs: Date.now() - startedAt });
            }
          };
          try {
            recorder.stop();
          } catch {
            stream.getTracks().forEach((t) => t.stop());
            resolve({ uri: null, durationMs: Date.now() - startedAt });
          }
        }),
    };
  } catch {
    return null;
  }
}
