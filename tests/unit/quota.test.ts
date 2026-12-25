import { beforeEach, describe, expect, it } from "vitest";
import { LIMITS } from "@/lib/shared/constants";
import type { ActiveSession } from "@/lib/shared/types";
import { resetConfigCacheForTests } from "@/lib/server/env";
import {
  estimateLlmCostInr,
  estimateSttCostInr,
  estimateTtsCostInr,
  reserveSessionCall,
} from "@/lib/server/quota";
import { resetMemoryStoreForTests } from "@/lib/server/session-store";

function makeSession(): ActiveSession {
  return {
    id: "sess-1",
    ownerId: "guest-1",
    creationId: "create-12345678",
    scenarioId: "help-customer",
    rubricVersion: "1.0.0",
    coachingLanguage: "en-IN",
    status: "active",
    revision: 0,
    learnerTurns: 0,
    turns: [],
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    mode: "mock",
    counters: {
      sttCalls: 0,
      roleplayCalls: 0,
      evalCalls: 0,
      ttsCalls: 0,
      ttsChars: 0,
    },
  };
}

describe("quota and cost estimation", () => {
  beforeEach(() => {
    resetConfigCacheForTests();
    resetMemoryStoreForTests();
  });

  it("estimates Sarvam costs matching published rates", () => {
    expect(estimateSttCostInr(60)).toBeCloseTo(0.49, 4);
    expect(estimateTtsCostInr(1000)).toBeCloseTo(2.0, 4);
    expect(estimateLlmCostInr(1_000_000, 1_000_000)).toBeCloseTo(35.0, 4);
  });

  it("enforces per-session STT, TTS, and eval caps", async () => {
    const s = makeSession();
    s.counters.sttCalls = LIMITS.SESSION_MAX_STT_CALLS;
    await expect(reserveSessionCall(s, "stt")).rejects.toThrow(/limit/i);

    s.counters.evalCalls = LIMITS.SESSION_MAX_EVAL_CALLS;
    await expect(reserveSessionCall(s, "eval")).rejects.toThrow(/limit/i);

    s.counters.ttsChars = LIMITS.SESSION_MAX_TTS_CHARS - 10;
    await expect(reserveSessionCall(s, "tts", 50)).rejects.toThrow(/limit/i);
  });
});
