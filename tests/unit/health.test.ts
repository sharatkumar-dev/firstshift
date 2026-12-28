import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";
import { resetConfigCacheForTests } from "@/lib/server/env";
import { getSessionStore } from "@/lib/server/session-store";

vi.mock("@/lib/server/session-store", () => ({ getSessionStore: vi.fn() }));

describe("deployment health", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SARVAM_MODE", "live");
    vi.stubEnv("SARVAM_API_KEY", "test-only-key");
    vi.stubEnv("RATE_LIMIT_HASH_SECRET", "test-only-rate-limit-secret");
    vi.stubEnv("STORE_MODE", "upstash");
    vi.stubEnv("DEMO_ENABLED", "true");
    vi.stubEnv("DEMO_BUDGET_LIMIT_INR", "600");
    resetConfigCacheForTests();
  });

  afterEach(() => {
    vi.resetAllMocks();
    vi.unstubAllEnvs();
    resetConfigCacheForTests();
  });

  it.each([
    ["SARVAM_API_KEY", "   "],
    ["RATE_LIMIT_HASH_SECRET", "short"],
  ])("flags invalid %s before reading Redis", async (key, value) => {
    vi.stubEnv(key, value);
    const response = await GET();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      ok: false, mode: "live", demoEnabled: false, storeMode: "upstash",
      reason: "CONFIG_UNAVAILABLE",
    });
    expect(getSessionStore).not.toHaveBeenCalled();
  });

  it("never returns raw storage errors", async () => {
    vi.mocked(getSessionStore).mockImplementation(() => {
      throw new Error("sensitive connection details");
    });
    const response = await GET();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      ok: false, mode: "live", demoEnabled: false, storeMode: "upstash",
      reason: "STORE_UNAVAILABLE",
    });
  });

  it("keeps live checks read-only and reports the remaining budget", async () => {
    vi.mocked(getSessionStore, { partial: true }).mockReturnValue({
      getUsageSnapshot: vi.fn().mockResolvedValue({ estimatedInr: 150 }),
    });
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      ok: true, demoEnabled: true, budgetRatioRemaining: 0.75,
    });
  });

  it("allows mock mode without credentials or a Redis connection", async () => {
    vi.stubEnv("SARVAM_MODE", "mock");
    vi.stubEnv("SARVAM_API_KEY", "");
    vi.stubEnv("RATE_LIMIT_HASH_SECRET", "");
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, mode: "mock" });
    expect(getSessionStore).not.toHaveBeenCalled();
  });
});
