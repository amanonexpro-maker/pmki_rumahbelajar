"use client";

import * as React from "react";

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative | undefined;
}

interface BrowserSpeechRecognitionResultList {
  length: number;
  [index: number]: BrowserSpeechRecognitionResult | undefined;
}

interface BrowserSpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: BrowserSpeechRecognitionResultList;
}

interface BrowserSpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

type WindowWithSpeechRecognition = Window & {
  SpeechRecognition?: BrowserSpeechRecognitionConstructor;
  webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
};

function getSpeechRecognitionConstructor(): BrowserSpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as WindowWithSpeechRecognition;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function subscribeNoop(): () => void {
  return () => {};
}

function getSpeechSupportSnapshot(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

function getSpeechSupportServerSnapshot(): boolean {
  return false;
}

export function appendDictationText(existing: string, dictated: string): string {
  const cleanDictated = dictated.trim();
  if (!cleanDictated) return existing;
  const trimmedExisting = existing.trimEnd();
  if (!trimmedExisting) return cleanDictated;
  return `${trimmedExisting} ${cleanDictated}`;
}

export function mapSpeechErrorToIndonesian(errorCode: string): string | null {
  switch (errorCode) {
    case "aborted":
      return null;
    case "not-allowed":
    case "service-not-allowed":
      return "Izin mikrofon belum diberikan. Aktifkan izin mikrofon di pengaturan browser untuk menggunakan dikte suara.";
    case "no-speech":
      return "Suara tidak terdeteksi. Coba berbicara lebih dekat ke mikrofon.";
    case "audio-capture":
      return "Mikrofon tidak ditemukan pada perangkat ini.";
    case "network":
      return "Dikte suara memerlukan koneksi internet yang stabil.";
    default:
      return "Dikte suara terhenti sementara. Silakan coba lagi.";
  }
}

export interface UseVoiceDictationOptions {
  lang?: string;
  onFinalTranscript: (transcript: string) => void;
}

export interface UseVoiceDictationResult {
  isSupported: boolean;
  isListening: boolean;
  interimTranscript: string;
  error: string | null;
  start: () => void;
  stop: () => void;
  toggle: () => void;
  clearError: () => void;
}

export function useVoiceDictation({
  lang = "id-ID",
  onFinalTranscript,
}: UseVoiceDictationOptions): UseVoiceDictationResult {
  const isSupported = React.useSyncExternalStore(
    subscribeNoop,
    getSpeechSupportSnapshot,
    getSpeechSupportServerSnapshot
  );

  const [isListening, setIsListening] = React.useState(false);
  const [interimTranscript, setInterimTranscript] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const recognitionRef = React.useRef<BrowserSpeechRecognition | null>(null);
  const onFinalRef = React.useRef(onFinalTranscript);

  React.useEffect(() => {
    onFinalRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  const stop = React.useCallback(() => {
    const instance = recognitionRef.current;
    if (instance) {
      try {
        instance.stop();
      } catch {
        // Ignore if already stopped
      }
    }
    setIsListening(false);
    setInterimTranscript("");
  }, []);

  const start = React.useCallback(() => {
    const SpeechCtor = getSpeechRecognitionConstructor();
    if (!SpeechCtor) {
      setError("Browser ini belum mendukung fitur dikte suara.");
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore stale instance cleanup
      }
      recognitionRef.current = null;
    }

    setError(null);
    setInterimTranscript("");

    const recognition = new SpeechCtor();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result?.[0]?.transcript ?? "";
        if (!transcript) continue;
        if (result?.isFinal) {
          finalChunk += `${transcript} `;
        } else {
          interimChunk += transcript;
        }
      }

      if (finalChunk.trim()) {
        onFinalRef.current(finalChunk.trim());
      }
      setInterimTranscript(interimChunk.trim());
    };

    recognition.onerror = (event) => {
      const message = mapSpeechErrorToIndonesian(event.error);
      if (message) setError(message);
      setIsListening(false);
      setInterimTranscript("");
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      setIsListening(false);
      setInterimTranscript("");
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      recognitionRef.current = null;
      setError("Tidak dapat memulai dikte suara. Pastikan mikrofon tersedia.");
      setIsListening(false);
    }
  }, [lang]);

  const toggle = React.useCallback(() => {
    if (isListening) {
      stop();
    } else {
      start();
    }
  }, [isListening, start, stop]);

  const clearError = React.useCallback(() => setError(null), []);

  React.useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore unmount abort errors
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    interimTranscript,
    error,
    start,
    stop,
    toggle,
    clearError,
  };
}

