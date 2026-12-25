export const SCENARIO_VERSION = "1.0.0";

export const LIMITS = {
  MAX_LEARNER_TURNS: 6,
  MIN_TURNS_TO_EVALUATE: 1,
  MAX_LEARNER_TEXT_CHARS: 500,
  MAX_CHARACTER_REPLY_CHARS: 220,
  MAX_SPOKEN_SUMMARY_CHARS: 600,
  MAX_AUDIO_UPLOAD_BYTES: 2 * 1024 * 1024, // 2 MB
  MAX_RECORDING_SECONDS: 25,
  PROVIDER_MAX_AUDIO_SECONDS: 30,
  SESSION_TTL_SECONDS: 60 * 60, // 60 min
  LOCK_TTL_SECONDS: 55,
  MAX_LOCAL_HISTORY: 30,
  // Per-session provider call caps (attempted calls)
  SESSION_MAX_STT_CALLS: 8,
  SESSION_MAX_ROLEPLAY_CALLS: 7,
  SESSION_MAX_EVAL_CALLS: 2,
  SESSION_MAX_TTS_CALLS: 10,
  SESSION_MAX_TTS_CHARS: 2600,
} as const;

export const TIMEOUTS_MS = {
  STT: 20_000,
  ROLEPLAY: 20_000,
  TTS: 20_000,
  EVALUATE: 45_000,
} as const;

/**
 * Published Sarvam pay-as-you-go rates (verified Dec 2026) used for
 * server-side estimated credit ledger tracking.
 */
export const SARVAM_RATES_INR = {
  STT_PER_MINUTE: 0.49,
  TTS_PER_1000_CHARS: 2.0,
  LLM_INPUT_PER_1M_TOKENS: 10.0,
  LLM_OUTPUT_PER_1M_TOKENS: 25.0,
} as const;

export const ALLOWED_AUDIO_EXTENSIONS = new Set([
  "webm",
  "mp4",
  "m4a",
  "wav",
  "ogg",
  "mp3",
]);

export const STORAGE_KEYS = {
  PREFERENCES: "firstshift.preferences.v1",
  HISTORY: "firstshift.history.v1",
} as const;

export const STORAGE_SCHEMA_VERSION = 1;
