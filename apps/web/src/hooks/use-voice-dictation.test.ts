import { describe, expect, it } from "vitest";
import {
  appendDictationText,
  mapSpeechErrorToIndonesian,
} from "./use-voice-dictation";

describe("use-voice-dictation helpers", () => {
  it("appends dictated text cleanly without overwriting existing content", () => {
    expect(appendDictationText("", "Kegiatan belajar berjalan lancar.")).toBe(
      "Kegiatan belajar berjalan lancar."
    );
    expect(
      appendDictationText(
        "Ringkasan operasional: 18 peserta didik aktif.",
        "Kehadiran meningkat pada bulan ini."
      )
    ).toBe(
      "Ringkasan operasional: 18 peserta didik aktif. Kehadiran meningkat pada bulan ini."
    );
    expect(appendDictationText("Teks awal   ", "  lanjutan suara  ")).toBe(
      "Teks awal lanjutan suara"
    );
    expect(appendDictationText("Teks awal", "   ")).toBe("Teks awal");
  });

  it("maps Web Speech API error codes to human-friendly Indonesian messages", () => {
    expect(mapSpeechErrorToIndonesian("aborted")).toBeNull();
    expect(mapSpeechErrorToIndonesian("not-allowed")).toContain(
      "Izin mikrofon belum diberikan"
    );
    expect(mapSpeechErrorToIndonesian("no-speech")).toContain(
      "Suara tidak terdeteksi"
    );
    expect(mapSpeechErrorToIndonesian("network")).toContain(
      "koneksi internet"
    );
  });
});

