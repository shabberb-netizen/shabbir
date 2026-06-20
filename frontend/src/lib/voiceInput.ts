// Voice input (speech-to-text). Web uses the built-in Web Speech API and works in
// the preview right now. Native (Android/iOS Expo Go) returns isSupported=false —
// real on-device STT lights up when the APK ships with a native STT module.

import { Platform } from "react-native";

export interface VoiceInputHandle {
  start: () => void;
  stop: () => void;
  isListening: () => boolean;
}

export interface VoiceInputOptions {
  onResult: (text: string, final: boolean) => void;
  onError?: (msg: string) => void;
  onStart?: () => void;
  onEnd?: () => void;
  lang?: string;
}

export function isVoiceInputSupported(): boolean {
  if (Platform.OS !== "web") return false;
  if (typeof window === "undefined") return false;
  const w = window as any;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function createVoiceInput(opts: VoiceInputOptions): VoiceInputHandle {
  if (!isVoiceInputSupported()) {
    return {
      start: () => opts.onError?.("Voice input needs the Android APK build. In the meantime, type to Ruby."),
      stop: () => {},
      isListening: () => false,
    };
  }
  const w = window as any;
  const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition;
  const recognition = new Recognition();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = opts.lang ?? "en-US";
  let listening = false;

  recognition.onresult = (event: any) => {
    let interim = "";
    let final = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const r = event.results[i];
      if (r.isFinal) final += r[0].transcript;
      else interim += r[0].transcript;
    }
    if (final) opts.onResult(final.trim(), true);
    else if (interim) opts.onResult(interim.trim(), false);
  };
  recognition.onerror = (e: any) => {
    listening = false;
    opts.onError?.(e?.error ?? "voice-error");
  };
  recognition.onstart = () => {
    listening = true;
    opts.onStart?.();
  };
  recognition.onend = () => {
    listening = false;
    opts.onEnd?.();
  };

  return {
    start: () => {
      try {
        recognition.start();
      } catch (e: any) {
        opts.onError?.(e?.message ?? "Couldn't start microphone.");
      }
    },
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    },
    isListening: () => listening,
  };
}
