import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { assertProductionSecretsConfigured } from "@/lib/server/auth";
import {
  DEV_HASH_SECRET_FALLBACK,
  resetConfigCacheForTests,
} from "@/lib/server/env";
import {
  assertBudgetAvailable,
  assertBurstLimit,
  assertDemoOpenForNewSession,
} from "@/lib/server/quota";
import { withSessionLock } from "@/lib/server/session-helpers";
import {
  getSessionStore,
  resetMemoryStoreForTests,
} from "@/lib/server/session-store";

describe("security, cookie-reset resistance, and global budget guards", () => {
  beforeEach(() => {
    vi.stubEnv("SARVAM_MODE", "live");
    vi.stubEnv("STORE_MODE", "memory");
    vi.stubEnv("DEMO_ENABLED", "true");
    vi.stubEnv("DEMO_TOTAL_ATTEMPTS", "3");
    vi.stubEnv("DEMO_BUDGET_LIMIT_INR", "10");
    vi.stubEnv("DEMO_STARTS_PER_HOUR", "2");
    vi.stubEnv("DEMO_STARTS_PER_HOUR_IP", "3");
    vi.stubEnv("DEMO_BURST_PER_MIN_IP", "5");
    vi.stubEnv("RATE_LIMIT_HASH_SECRET", "a-strong-test-secret-over-16-chars");
    resetConfigCacheForTests();
    resetMemoryStoreForTests();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetConfigCacheForTests();
    resetMemoryStoreForTests();
  });

  it("blocks cookie-reset bypass using the independent IP-level hourly cap", async () => {
    const sameIp = "iphash-abc";
    // Rotating guest cookies on every request
    await assertDemoOpenForNewSession("guest-1", sameIp);
    await assertDemoOpenForNewSession("guest-2", sameIp);
    await assertDemoOpenForNewSession("guest-3", sameIp);

    await expect(
      assertDemoOpenForNewSession("guest-4", sameIp)
    ).rejects.toMatchObject({ status: 429, code: "RATE_LIMITED" });
  });

  it("blocks burst request floods per IP", async () => {
    for (let i = 0; i < 5; i++) {
      await assertBurstLimit("iphash-burst");
    }
    await expect(assertBurstLimit("iphash-burst")).rejects.toMatchObject({
      status: 429,
      code: "RATE_LIMITED",
    });
  });

  it("enforces global attempt cap atomically under concurrent starts", async () => {
    const results = await Promise.allSettled([
      assertDemoOpenForNewSession("g1", "ip1"),
      assertDemoOpenForNewSession("g2", "ip2"),
      assertDemoOpenForNewSession("g3", "ip3"),
      assertDemoOpenForNewSession("g4", "ip4"),
      assertDemoOpenForNewSession("g5", "ip5"),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled).toHaveLength(3);
    expect(rejected).toHaveLength(2);
    for (const r of rejected) {
      expect((r as PromiseRejectedResult).reason).toMatchObject({
        status: 503,
        code: "BUDGET_REACHED",
      });
    }
  });

  it("halts requests when global estimated spend guardrail is reached", async () => {
    await getSessionStore().addUsage({ estimatedInr: 10.5 });
    await expect(assertBudgetAvailable()).rejects.toMatchObject({
      status: 503,
      code: "BUDGET_REACHED",
    });
  });

  it("pauses new sessions when DEMO_ENABLED is false", async () => {
    vi.stubEnv("DEMO_ENABLED", "false");
    resetConfigCacheForTests();
    await expect(
      assertDemoOpenForNewSession("g1", "ip1")
    ).rejects.toMatchObject({ status: 503, code: "DEMO_PAUSED" });
  });

  it("refuses weak default hash secret in production live mode", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SARVAM_MODE", "live");
    vi.stubEnv("RATE_LIMIT_HASH_SECRET", DEV_HASH_SECRET_FALLBACK);
    resetConfigCacheForTests();
    expect(() => assertProductionSecretsConfigured()).toThrow(
      /rate-limit secret/i
    );
  });

  it("prevents concurrent double execution on the same session lock", async () => {
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((res) => {
      releaseFirst = res;
    });

    const p1 = withSessionLock("sess-lock-1", async () => {
      await firstGate;
      return "first";
    });

    await expect(
      withSessionLock("sess-lock-1", async () => "second")
    ).rejects.toMatchObject({ status: 409, code: "SESSION_BUSY" });

    releaseFirst();
    await expect(p1).resolves.toBe("first");

    // Lock released cleanly after completion
    await expect(
      withSessionLock("sess-lock-1", async () => "after")
    ).resolves.toBe("after");
  });
});
