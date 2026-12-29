"use client";

import { LIMITS } from "@/lib/shared/constants";

export type RecordingResult = {
  blob: Blob;
  mimeType: string;
  extension: string;
  durationSeconds: number;
};

export function pickSupportedMimeType(): {
  mimeType: string;
  extension: string;
} {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return { mimeType: "audio/webm", extension: "webm" };
  }
  const candidates = [
    { mimeType: "audio/webm;codecs=opus", extension: "webm" },
    { mimeType: "audio/webm", extension: "webm" },
    { mimeType: "audio/mp4", extension: "mp4" },
    { mimeType: "audio/ogg;codecs=opus", extension: "ogg" },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: "", extension: "webm" };
}

export function isVoiceRecordingSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== "undefined"
  );
}

export class VoiceRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: BlobPart[] = [];
  private startedAt = 0;
  private mimeType = "audio/webm";
  private extension = "webm";
  private cancelled = false;
  private autoStopTimer: number | null = null;

  async start(onAutoStop?: (result: RecordingResult) => void): Promise<void> {
    this.cancelled = false;
    this.chunks = [];

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
      },
    });
    this.stream = stream;

    const picked = pickSupportedMimeType();
    this.mimeType = picked.mimeType || "audio/webm";
    this.extension = picked.extension;

    const recorder = picked.mimeType
      ? new MediaRecorder(stream, { mimeType: picked.mimeType })
      : new MediaRecorder(stream);

    this.mediaRecorder = recorder;
    this.startedAt = Date.now();

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        this.chunks.push(ev.data);
      }
    };

    recorder.start(250);

    if (onAutoStop) {
      this.autoStopTimer = window.setTimeout(() => {
        if (this.mediaRecorder && this.mediaRecorder.state === "recording") {
          void this.stop().then((res) => {
            if (res && !this.cancelled) onAutoStop(res);
          });
        }
      }, LIMITS.MAX_RECORDING_SECONDS * 1000);
    }
  }

  async stop(): Promise<RecordingResult | null> {
    if (this.autoStopTimer) {
      window.clearTimeout(this.autoStopTimer);
      this.autoStopTimer = null;
    }

    const recorder = this.mediaRecorder;
    if (!recorder || recorder.state === "inactive") {
      this.cleanupStream();
      return null;
    }

    return new Promise((resolve) => {
      recorder.onstop = () => {
        const durationSeconds = Math.max(
          1,
          Math.round((Date.now() - this.startedAt) / 1000)
        );
        const rawType = recorder.mimeType || this.mimeType || "audio/webm";
        // Strip ";codecs=..." parameters so multipart Content-Type passes strict provider allowlists
        const cleanType = rawType.split(";", 1)[0]?.trim().toLowerCase() || "audio/webm";
        const blob = new Blob(this.chunks, { type: cleanType });
        this.cleanupStream();
        if (this.cancelled || blob.size === 0) {
          resolve(null);
          return;
        }
        resolve({
          blob,
          mimeType: cleanType,
          extension: this.extension,
          durationSeconds: Math.min(LIMITS.MAX_RECORDING_SECONDS, durationSeconds),
        });
      };
      recorder.stop();
    });
  }

  cancel(): void {
    this.cancelled = true;
    if (this.autoStopTimer) {
      window.clearTimeout(this.autoStopTimer);
      this.autoStopTimer = null;
    }
    try {
      if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
        this.mediaRecorder.stop();
      }
    } catch {
      // ignore stop errors on cancel
    }
    this.cleanupStream();
    this.chunks = [];
  }

  private cleanupStream(): void {
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    this.mediaRecorder = null;
  }
}
