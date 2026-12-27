import { LIMITS, SARVAM_RATES_INR } from "@/lib/shared/constants";
import type { ActiveSession } from "@/lib/shared/types";
import { getServerConfig } from "./env";
import { AppError } from "./errors";
import { getSessionStore } from "./session-store";

export function estimateSttCostInr(seconds: number): number {
  return (Math.max(1, seconds) / 60) * SARVAM_RATES_INR.STT_PER_MINUTE;
}

export function estimateTtsCostInr(chars: number): number {
  return (Math.max(0, chars) / 1000) * SARVAM_RATES_INR.TTS_PER_1000_CHARS;
}

export function estimateLlmCostInr(
  inputTokens: number,
  outputTokens: number
): number {
  return (
    (inputTokens / 1_000_000) * SARVAM_RATES_INR.LLM_INPUT_PER_1M_TOKENS +
    (outputTokens / 1_000_000) * SARVAM_RATES_INR.LLM_OUTPUT_PER_1M_TOKENS
  );
}

export async function assertBurstLimit(ipHash: string): Promise<void> {
  const cfg = getServerConfig();
  const store = getSessionStore();
  const burstCount = await store.incrementCounter(`burst:ip:${ipHash}`, 60);
  if (burstCount > cfg.demoBurstPerMinuteIp) {
    throw new AppError(
      429,
      "RATE_LIMITED",
      "Too many requests right now. Please wait a moment and try again.",
      true
    );
  }
}

export async function assertDemoOpenForNewSession(
  guestHash: string,
  ipHash?: string
): Promise<void> {
  const cfg = getServerConfig();
  if (!cfg.demoEnabled) {
    throw new AppError(
      503,
      "DEMO_PAUSED",
      "The public practice demo is temporarily paused.",
      false
    );
  }

  const store = getSessionStore();

  // Independent IP-level hourly limit (prevents cookie-reset bypass)
  if (ipHash) {
    const ipStartsThisHour = await store.incrementCounter(
      `starts:ip:${ipHash}`,
      3600
    );
    if (ipStartsThisHour > cfg.demoStartsPerHourIp) {
      throw new AppError(
        429,
        "RATE_LIMITED",
        "Too many practice sessions started from this network recently. Please try again later.",
        true
      );
    }
  }

  // Hourly rate limit per anonymous browser/cookie
  const startsThisHour = await store.incrementCounter(
    `starts:guest:${guestHash}`,
    3600
  );
  if (startsThisHour > cfg.demoStartsPerHour) {
    throw new AppError(
      429,
      "RATE_LIMITED",
      "You have started several practice sessions recently. Please wait a bit before starting another.",
      true
    );
  }

  // Only enforce paid credit caps in live mode
  if (cfg.sarvamMode === "live") {
    const ledger = await store.getUsageSnapshot();
    if (ledger.estimatedInr >= cfg.demoBudgetLimitInr) {
      throw new AppError(
        503,
        "BUDGET_REACHED",
        "The hackathon demo spend guardrail has been reached.",
        false
      );
    }
    // Atomic increment prevents concurrent requests from slipping past the global attempt cap
    const attemptNumber = await store.incrementCounter("global:totalAttempts");
    if (attemptNumber > cfg.demoTotalAttempts) {
      throw new AppError(
        503,
        "BUDGET_REACHED",
        "The hackathon demo credit limit has been reached.",
        false
      );
    }
    await store.addUsage({ totalAttempts: 1 });
  }
}

export async function assertBudgetAvailable(): Promise<void> {
  const cfg = getServerConfig();
  if (!cfg.demoEnabled) {
    throw new AppError(
      503,
      "DEMO_PAUSED",
      "The public practice demo is temporarily paused.",
      false
    );
  }
  if (cfg.sarvamMode !== "live") return;

  const store = getSessionStore();
  const ledger = await store.getUsageSnapshot();
  if (ledger.estimatedInr >= cfg.demoBudgetLimitInr) {
    throw new AppError(
      503,
      "BUDGET_REACHED",
      "The hackathon demo spend guardrail has been reached.",
      false
    );
  }
}

export async function reserveSessionCall(
  session: ActiveSession,
  kind: "stt" | "roleplay" | "eval" | "tts",
  ttsChars = 0
): Promise<void> {
  await assertBudgetAvailable();

  if (kind === "stt") {
    if (session.counters.sttCalls >= LIMITS.SESSION_MAX_STT_CALLS) {
      throw new AppError(
        429,
        "SESSION_STT_LIMIT",
        "Voice transcription limit reached for this attempt. You can continue by typing your reply.",
        false
      );
    }
    session.counters.sttCalls += 1;
  } else if (kind === "roleplay") {
    if (session.counters.roleplayCalls >= LIMITS.SESSION_MAX_ROLEPLAY_CALLS) {
      throw new AppError(
        429,
        "SESSION_TURN_LIMIT",
        "Turn limit reached for this attempt. Please finish to view your coaching report.",
        false
      );
    }
    session.counters.roleplayCalls += 1;
  } else if (kind === "eval") {
    if (session.counters.evalCalls >= LIMITS.SESSION_MAX_EVAL_CALLS) {
      throw new AppError(
        429,
        "SESSION_EVAL_LIMIT",
        "Evaluation retry limit reached for this attempt.",
        false
      );
    }
    session.counters.evalCalls += 1;
  } else if (kind === "tts") {
    if (
      session.counters.ttsCalls >= LIMITS.SESSION_MAX_TTS_CALLS ||
      session.counters.ttsChars + ttsChars > LIMITS.SESSION_MAX_TTS_CHARS
    ) {
      throw new AppError(
        429,
        "SESSION_TTS_LIMIT",
        "Audio playback limit reached for this attempt. Text remains available.",
        false
      );
    }
    session.counters.ttsCalls += 1;
    session.counters.ttsChars += ttsChars;
  }
}

export async function recordUsage(entry: {
  sttCalls?: number;
  sttSeconds?: number;
  roleplayCalls?: number;
  evalCalls?: number;
  ttsCalls?: number;
  ttsChars?: number;
  llmInputTokens?: number;
  llmOutputTokens?: number;
}): Promise<void> {
  const cfg = getServerConfig();
  if (cfg.sarvamMode !== "live") return;

  const estimatedInr =
    (entry.sttSeconds ? estimateSttCostInr(entry.sttSeconds) : 0) +
    (entry.ttsChars ? estimateTtsCostInr(entry.ttsChars) : 0) +
    (entry.llmInputTokens || entry.llmOutputTokens
      ? estimateLlmCostInr(
          entry.llmInputTokens || 0,
          entry.llmOutputTokens || 0
        )
      : 0);

  const store = getSessionStore();
  await store.addUsage({ ...entry, estimatedInr });
}
