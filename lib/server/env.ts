import type { NextRequest } from "next/server";

export type SarvamMode = "live" | "mock";
export type StoreMode = "upstash" | "memory";

export type ServerConfig = {
  isProduction: boolean;
  sarvamApiKey: string;
  sarvamMode: SarvamMode;
  sarvamBaseUrl: string;
  sttModel: string;
  roleplayModel: string;
  evaluatorModel: string;
  ttsModel: string;
  enVoice: string;
  knVoice: string;
  storeMode: StoreMode;
  upstashUrl: string;
  upstashToken: string;
  rateLimitHashSecret: string;
  demoEnabled: boolean;
  demoTotalAttempts: number;
  demoBudgetLimitInr: number;
  demoStartsPerHour: number;
  demoStartsPerHourIp: number;
  demoBurstPerMinuteIp: number;
};

export const DEV_HASH_SECRET_FALLBACK = "dev-local-hash-secret-firstshift";

let cached: ServerConfig | null = null;

export function getServerConfig(): ServerConfig {
  if (cached) return cached;

  const isProduction = process.env.NODE_ENV === "production";
  const sarvamModeRaw = (process.env.SARVAM_MODE || "mock").toLowerCase();
  const sarvamMode: SarvamMode = sarvamModeRaw === "live" ? "live" : "mock";

  const storeModeRaw = (
    process.env.STORE_MODE ||
    (isProduction && sarvamMode === "live" ? "upstash" : "memory")
  ).toLowerCase();
  const storeMode: StoreMode = storeModeRaw === "upstash" ? "upstash" : "memory";

  cached = {
    isProduction,
    sarvamApiKey: process.env.SARVAM_API_KEY || "",
    sarvamMode,
    sarvamBaseUrl: "https://api.sarvam.ai",
    sttModel: process.env.SARVAM_STT_MODEL || "saaras:v4",
    roleplayModel:
      process.env.SARVAM_ROLEPLAY_MODEL || "sarvam-105b-conversations",
    evaluatorModel: process.env.SARVAM_EVALUATOR_MODEL || "sarvam-105b",
    ttsModel: process.env.SARVAM_TTS_MODEL || "bulbul:v4-flash",
    enVoice: process.env.SARVAM_EN_VOICE || "simran_en_customer",
    knVoice: process.env.SARVAM_KN_VOICE || "shubh_enhi_ads",
    storeMode,
    upstashUrl: process.env.UPSTASH_REDIS_REST_URL || "",
    upstashToken: process.env.UPSTASH_REDIS_REST_TOKEN || "",
    rateLimitHashSecret:
      process.env.RATE_LIMIT_HASH_SECRET || DEV_HASH_SECRET_FALLBACK,
    demoEnabled: (process.env.DEMO_ENABLED || "true").toLowerCase() !== "false",
    demoTotalAttempts: Math.max(
      1,
      Number.parseInt(process.env.DEMO_TOTAL_ATTEMPTS || "120", 10) || 120
    ),
    demoBudgetLimitInr: Math.max(
      1,
      Number.parseFloat(process.env.DEMO_BUDGET_LIMIT_INR || "600") || 600
    ),
    demoStartsPerHour: Math.max(
      1,
      Number.parseInt(process.env.DEMO_STARTS_PER_HOUR || "6", 10) || 6
    ),
    demoStartsPerHourIp: Math.max(
      1,
      Number.parseInt(process.env.DEMO_STARTS_PER_HOUR_IP || "10", 10) || 10
    ),
    demoBurstPerMinuteIp: Math.max(
      5,
      Number.parseInt(process.env.DEMO_BURST_PER_MIN_IP || "45", 10) || 45
    ),
  };

  return cached;
}

export function resetConfigCacheForTests() {
  cached = null;
}

export function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) {
    // Allow non-browser server-side probes / curl in dev, enforce strictly if origin header present
    return process.env.NODE_ENV !== "production" || req.method === "GET";
  }
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!host) return false;
  try {
    const parsed = new URL(origin);
    return parsed.host === host;
  } catch {
    return false;
  }
}
