"use client";

import * as React from "react";
import { Mic, Square } from "lucide-react";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/cn";

export interface VoiceDictationButtonProps {
  isSupported: boolean;
  isListening: boolean;
  disabled?: boolean;
  onToggle: () => void;
  className?: string;
}

export function VoiceDictationButton({
  isSupported,
  isListening,
  disabled = false,
  onToggle,
  className,
}: VoiceDictationButtonProps) {
  if (!isSupported) return null;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      aria-pressed={isListening}
      aria-label={
        isListening
          ? "Hentikan dikte suara"
          : "Mulai dikte suara Bahasa Indonesia"
      }
      className={cn(
        "inline-flex items-center gap-1 rounded-control px-2 py-1 text-xs font-medium transition-colors focus-ring cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        isListening
          ? "border border-danger/40 bg-danger-soft text-danger"
          : "border border-border bg-surface text-secondary-foreground hover:text-foreground hover:border-border-strong",
        className
      )}
    >
      <Icon icon={isListening ? Square : Mic} size="xs" />
      <span>{isListening ? "Hentikan dikte" : "Dikte suara"}</span>
    </button>
  );
}

export interface VoiceDictationStatusProps {
  isListening: boolean;
  interimTranscript: string;
  error: string | null;
}

export function VoiceDictationStatus({
  isListening,
  interimTranscript,
  error,
}: VoiceDictationStatusProps) {
  if (!isListening && !error) return null;

  if (error) {
    return (
      <p role="alert" className="text-xs text-danger">
        {error}
      </p>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-control border border-primary/30 bg-primary-soft/50 px-3 py-2 text-xs text-foreground space-y-0.5"
    >
      <p className="font-medium text-primary">
        Mendengarkan (Bahasa Indonesia)...
      </p>
      <p className="text-secondary-foreground">
        {interimTranscript
          ? `“${interimTranscript}”`
          : "Silakan berbicara dengan jelas. Teks akan disambungkan otomatis ke kolom ringkasan."}
      </p>
    </div>
  );
}

