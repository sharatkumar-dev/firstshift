import { assertProductionSecretsConfigured } from "@/lib/server/auth";
import { getServerConfig } from "@/lib/server/env";
import { noStoreJson } from "@/lib/server/errors";
import { getSessionStore } from "@/lib/server/session-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const cfg = getServerConfig();
  let budgetRatioRemaining = 1;

  function unavailable(reason: "CONFIG_UNAVAILABLE" | "STORE_UNAVAILABLE") {
    return noStoreJson(
      {
        ok: false,
        mode: cfg.sarvamMode,
        demoEnabled: false,
        storeMode: cfg.storeMode,
        reason,
      },
      503
    );
  }

  // Check prerequisites without sending a paid request or exposing credentials.
  if (cfg.sarvamMode === "live") {
    if (!cfg.sarvamApiKey.trim()) return unavailable("CONFIG_UNAVAILABLE");
    try {
      assertProductionSecretsConfigured();
    } catch {
      return unavailable("CONFIG_UNAVAILABLE");
    }
  }

  try {
    if (cfg.sarvamMode === "live") {
      const store = getSessionStore();
      const snap = await store.getUsageSnapshot();
      budgetRatioRemaining = Math.max(
        0,
        Math.min(1, 1 - snap.estimatedInr / cfg.demoBudgetLimitInr)
      );
    }
  } catch {
    return unavailable("STORE_UNAVAILABLE");
  }

  return noStoreJson({
    ok: true,
    mode: cfg.sarvamMode,
    demoEnabled: cfg.demoEnabled && budgetRatioRemaining > 0,
    storeMode: cfg.storeMode,
    budgetRatioRemaining: Number(budgetRatioRemaining.toFixed(2)),
  });
}
