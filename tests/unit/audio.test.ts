import { describe, expect, it } from "vitest";
import {
  detectAudioMimeFromBytes,
  normalizeAudioMimeType,
} from "@/lib/server/session-helpers";

describe("STT audio MIME normalization", () => {
  it("strips codecs parameters rejected by Sarvam STT allowlist", () => {
    expect(normalizeAudioMimeType("audio/webm;codecs=opus")).toBe("audio/webm");
    expect(normalizeAudioMimeType("audio/ogg;codecs=opus")).toBe("audio/ogg");
    expect(normalizeAudioMimeType("audio/mp4;codecs=mp4a.40.2")).toBe(
      "audio/mp4"
    );
    expect(normalizeAudioMimeType("AUDIO/MPEG; charset=utf-8")).toBe(
      "audio/mpeg"
    );
  });

  it("detects container MIME type from magic bytes", () => {
    const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x00, 0x00, 0x00]);
    const wav = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00]);
    const ogg = new Uint8Array([0x4f, 0x67, 0x67, 0x53, 0x00, 0x00, 0x00, 0x00]);
    const mp3 = new Uint8Array([0x49, 0x44, 0x33, 0x03, 0x00, 0x00, 0x00, 0x00]);
    const mp4 = new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70]);

    expect(detectAudioMimeFromBytes(webm)).toBe("audio/webm");
    expect(detectAudioMimeFromBytes(wav)).toBe("audio/wav");
    expect(detectAudioMimeFromBytes(ogg)).toBe("audio/ogg");
    expect(detectAudioMimeFromBytes(mp3)).toBe("audio/mpeg");
    expect(detectAudioMimeFromBytes(mp4)).toBe("audio/mp4");
    expect(detectAudioMimeFromBytes(new Uint8Array([0, 1, 2, 3]))).toBeNull();
  });

  it("falls back to magic-byte MIME when client MIME is unknown", () => {
    const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x00, 0x00, 0x00]);
    expect(normalizeAudioMimeType("application/octet-stream", webm)).toBe(
      "audio/webm"
    );
    expect(normalizeAudioMimeType(undefined, webm)).toBe("audio/webm");
  });
});
