"use client";

/**
 * Browser audio player with in-memory blob caching so Replay never
 * triggers a duplicate paid Sarvam TTS call.
 */
export class CachedAudioPlayer {
  private audio: HTMLAudioElement | null = null;
  private readonly cache = new Map<string, string>();
  private currentKey: string | null = null;

  getCachedUrl(key: string): string | null {
    return this.cache.get(key) ?? null;
  }

  setCachedBlob(key: string, blob: Blob): string {
    const existing = this.cache.get(key);
    if (existing) return existing;
    const url = URL.createObjectURL(blob);
    this.cache.set(key, url);
    return url;
  }

  async playUrl(
    key: string,
    url: string,
    callbacks?: {
      onEnded?: () => void;
      onError?: () => void;
    }
  ): Promise<boolean> {
    this.stop();
    const audio = new Audio(url);
    this.audio = audio;
    this.currentKey = key;

    audio.onended = () => {
      if (this.currentKey === key) {
        this.currentKey = null;
        this.audio = null;
        callbacks?.onEnded?.();
      }
    };
    audio.onerror = () => {
      if (this.currentKey === key) {
        this.currentKey = null;
        this.audio = null;
        callbacks?.onError?.();
      }
    };

    try {
      await audio.play();
      return true;
    } catch {
      // Autoplay blocked or unsupported playback
      this.currentKey = null;
      this.audio = null;
      return false;
    }
  }

  stop(): void {
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio.onended = null;
      this.audio.onerror = null;
      this.audio = null;
    }
    this.currentKey = null;
  }

  dispose(): void {
    this.stop();
    for (const url of this.cache.values()) {
      URL.revokeObjectURL(url);
    }
    this.cache.clear();
  }
}
