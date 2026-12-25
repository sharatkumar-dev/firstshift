import { getServerConfig } from "@/lib/server/env";
import { noStoreJson } from "@/lib/server/errors";
import { getSessionStore } from "@/lib/server/session-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const cfg = getServerConfig();
  let budgetRatioRemaining = 1;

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
    return noStoreJson(
      {
        ok: false,
        mode: cfg.sarvamMode,
        demoEnabled: false,
        storeMode: cfg.storeMode,
      },
      503
    );
  }

  return noStoreJson({
    ok: true,
    mode: cfg.sarvamMode,
    demoEnabled: cfg.demoEnabled && budgetRatioRemaining > 0,
    storeMode: cfg.storeMode,
    budgetRatioRemaining: Number(budgetRatioRemaining.toFixed(2)),
  });
}
