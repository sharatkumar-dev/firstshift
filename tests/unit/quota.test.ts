import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SCENARIOS } from "@/lib/scenarios";
import { runValidatedEvaluation } from "@/lib/server/evaluator";
import type { SarvamAdapter } from "@/lib/server/sarvam/types";
import { LIMITS } from "@/lib/shared/constants";
import type { ActiveSession } from "@/lib/shared/types";
import { resetConfigCacheForTests } from "@/lib/server/env";
import {
  estimateLlmCostInr,
  estimateSttCostInr,
  estimateTtsCostInr,
  reserveSessionCall,
} from "@/lib/server/quota";
import { getSessionStore, resetMemoryStoreForTests } from "@/lib/server/session-store";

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

describe("evaluation attempt persistence", () => {
  beforeEach(() => {
    // Exercise the live usage ledger with an entirely mocked provider.
    vi.stubEnv("SARVAM_MODE", "live");
    vi.stubEnv("STORE_MODE", "memory");
    vi.stubEnv("DEMO_ENABLED", "true");
    vi.stubEnv("DEMO_BUDGET_LIMIT_INR", "600");
    resetConfigCacheForTests();
    resetMemoryStoreForTests();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetConfigCacheForTests();
    resetMemoryStoreForTests();
  });

  async function setup(
    generateEvaluation: SarvamAdapter["generateEvaluation"]
  ) {
    const session: ActiveSession = {
      ...makeSession(),
      status: "ending",
      mode: "live",
    };
    const store = getSessionStore();
    await store.saveSession(session);
    const adapter: SarvamAdapter = {
      mode: "live",
      transcribeAudio: vi.fn(),
      generateRoleplayReply: vi.fn(),
      generateEvaluation,
      synthesizeSpeech: vi.fn(),
    };

    // Reload the session on each attempt, as the API route does.
    const evaluate = async () => {
      const persisted = await store.getSession(session.id);
      if (!persisted) throw new Error("Expected persisted session");
      return runValidatedEvaluation({
        session: persisted,
        scenario: SCENARIOS[persisted.scenarioId],
        adapter,
      });
    };

    return { session, store, evaluate };
  }

  it("counts failed provider attempts and blocks further calls after the cap", async () => {
    const generateEvaluation = vi.fn<SarvamAdapter["generateEvaluation"]>()
      .mockRejectedValue(new Error("Provider unavailable"));
    const { session, store, evaluate } = await setup(generateEvaluation);

    for (let i = 1; i <= LIMITS.SESSION_MAX_EVAL_CALLS; i++) {
      await expect(evaluate()).rejects.toThrow("Provider unavailable");
      expect((await store.getSession(session.id))?.counters.evalCalls).toBe(i);
      expect((await store.getUsageSnapshot()).evalCalls).toBe(i);
    }

    await expect(evaluate()).rejects.toMatchObject({ code: "SESSION_EVAL_LIMIT" });
    expect(generateEvaluation).toHaveBeenCalledTimes(LIMITS.SESSION_MAX_EVAL_CALLS);
  });

  it("persists the original and repair attempts when both responses are invalid", async () => {
    const generateEvaluation = vi.fn<SarvamAdapter["generateEvaluation"]>()
      .mockResolvedValue({ rawJson: null, inputTokens: 100, outputTokens: 20 });
    const { session, store, evaluate } = await setup(generateEvaluation);

    await expect(evaluate()).rejects.toMatchObject({ code: "INVALID_EVALUATION" });
    expect((await store.getSession(session.id))?.counters.evalCalls).toBe(2);
    expect(await store.getUsageSnapshot()).toMatchObject({
      evalCalls: 2,
      llmInputTokens: 200,
      llmOutputTokens: 40,
    });
    await expect(evaluate()).rejects.toMatchObject({ code: "SESSION_EVAL_LIMIT" });
    expect(generateEvaluation).toHaveBeenCalledTimes(2);
  });
});
