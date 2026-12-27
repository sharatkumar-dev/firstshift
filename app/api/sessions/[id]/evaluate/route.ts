import type { NextRequest } from "next/server";
import { SCENARIOS } from "@/lib/scenarios";
import { assertSameOrigin, getRateLimitIdentifiers } from "@/lib/server/auth";
import { AppError, jsonError, noStoreJson } from "@/lib/server/errors";
import { runValidatedEvaluation } from "@/lib/server/evaluator";
import { assertBurstLimit } from "@/lib/server/quota";
import { getSarvamAdapter } from "@/lib/server/sarvam";
import {
  requireOwnedSession,
  withSessionLock,
} from "@/lib/server/session-helpers";
import { getSessionStore } from "@/lib/server/session-store";
import { LIMITS } from "@/lib/shared/constants";
import { EvaluateSessionRequestSchema } from "@/lib/shared/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const { ipHash } = getRateLimitIdentifiers(req, null);
    await assertBurstLimit(ipHash);
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = EvaluateSessionRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        400,
        "INVALID_INPUT",
        "Invalid evaluation request.",
        false
      );
    }

    const store = getSessionStore();
    const assessment = await withSessionLock(id, async () => {
      const session = await requireOwnedSession(req, id);

      // Idempotent return if already evaluated for this frozen transcript
      if (session.status === "assessed" && session.assessment) {
        return session.assessment;
      }

      if (session.status === "abandoned") {
        throw new AppError(
          409,
          "SESSION_ABANDONED",
          "This practice session was abandoned.",
          false
        );
      }

      if (session.learnerTurns < LIMITS.MIN_TURNS_TO_EVALUATE) {
        throw new AppError(
          400,
          "TOO_FEW_TURNS",
          "Send at least one reply before finishing your practice.",
          false
        );
      }

      const scenario = SCENARIOS[session.scenarioId];
      if (!scenario) {
        throw new AppError(400, "UNKNOWN_SCENARIO", "Scenario not found.", false);
      }

      // Freeze session before evaluation so no more turns can be appended
      session.status = "ending";
      await store.saveSession(session);

      const adapter = getSarvamAdapter();
      const evaluated = await runValidatedEvaluation({
        session,
        scenario,
        adapter,
      });

      session.assessment = evaluated;
      session.status = "assessed";
      await store.saveSession(session);

      return evaluated;
    });

    return noStoreJson({ assessment });
  } catch (err) {
    return jsonError(err);
  }
}
