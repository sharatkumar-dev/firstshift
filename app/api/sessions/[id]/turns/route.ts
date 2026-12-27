import type { NextRequest } from "next/server";
import { SCENARIOS } from "@/lib/scenarios";
import { assertSameOrigin, getRateLimitIdentifiers } from "@/lib/server/auth";
import { AppError, jsonError, noStoreJson } from "@/lib/server/errors";
import {
  assertBurstLimit,
  recordUsage,
  reserveSessionCall,
} from "@/lib/server/quota";
import { getSarvamAdapter } from "@/lib/server/sarvam";
import {
  requireOwnedSession,
  withSessionLock,
} from "@/lib/server/session-helpers";
import { getSessionStore } from "@/lib/server/session-store";
import { LIMITS } from "@/lib/shared/constants";
import { SubmitTurnRequestSchema } from "@/lib/shared/schemas";
import type { Turn } from "@/lib/shared/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

type TurnResponsePayload = {
  learnerTurn: Turn;
  characterTurn: Turn;
  revision: number;
  learnerTurns: number;
  remainingTurns: number;
  status: string;
  reachedTurnCap: boolean;
};

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const { ipHash } = getRateLimitIdentifiers(req, null);
    await assertBurstLimit(ipHash);
    const { id } = await context.params;
    // Verify session ownership BEFORE checking idempotency cache
    await requireOwnedSession(req, id);
    const body = await req.json().catch(() => null);
    const parsed = SubmitTurnRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        400,
        "INVALID_INPUT",
        parsed.error.issues[0]?.message || "Please enter a valid reply.",
        false
      );
    }

    const { idempotencyId, expectedRevision, text, inputType } = parsed.data;
    const store = getSessionStore();
    const idemKey = `turn:${id}:${idempotencyId}`;

    const cached = await store.getIdempotent<TurnResponsePayload>(idemKey);
    if (cached) {
      return noStoreJson(cached);
    }

    const payload = await withSessionLock(id, async () => {
      const cachedLocked =
        await store.getIdempotent<TurnResponsePayload>(idemKey);
      if (cachedLocked) return cachedLocked;

      const session = await requireOwnedSession(req, id);
      if (session.status !== "active") {
        throw new AppError(
          409,
          "SESSION_NOT_ACTIVE",
          "This practice session has already finished.",
          false
        );
      }

      if (session.revision !== expectedRevision) {
        throw new AppError(
          409,
          "STALE_REVISION",
          "The conversation updated in another action. Please retry.",
          true
        );
      }

      if (session.learnerTurns >= LIMITS.MAX_LEARNER_TURNS) {
        throw new AppError(
          409,
          "TURN_CAP_REACHED",
          "You have completed all 6 replies. Finish to see your coaching report.",
          false
        );
      }

      const scenario = SCENARIOS[session.scenarioId];
      if (!scenario) {
        throw new AppError(400, "UNKNOWN_SCENARIO", "Scenario not found.", false);
      }

      const now = new Date().toISOString();
      const learnerTurnNumber = session.learnerTurns + 1;
      const learnerTurn: Turn = {
        id: `l${learnerTurnNumber}`,
        speaker: "learner",
        text,
        inputType,
        createdAt: now,
      };

      const isFinalTurn = learnerTurnNumber >= LIMITS.MAX_LEARNER_TURNS;

      await reserveSessionCall(session, "roleplay");
      await store.saveSession(session);
      await recordUsage({ roleplayCalls: 1 });

      const adapter = getSarvamAdapter();
      const roleplay = await adapter.generateRoleplayReply({
        sessionId: session.id,
        scenario,
        turns: [...session.turns, learnerTurn],
        isFinalTurn,
      });

      await recordUsage({
        llmInputTokens: roleplay.inputTokens,
        llmOutputTokens: roleplay.outputTokens,
      });

      const characterTurn: Turn = {
        id: `c${learnerTurnNumber}`,
        speaker: "character",
        text: roleplay.replyText,
        inputType: "system",
        createdAt: new Date().toISOString(),
      };

      // Commit learner + character turn atomically after successful model response
      session.turns.push(learnerTurn, characterTurn);
      session.learnerTurns = learnerTurnNumber;
      session.revision += 1;
      await store.saveSession(session);

      const responsePayload: TurnResponsePayload = {
        learnerTurn,
        characterTurn,
        revision: session.revision,
        learnerTurns: session.learnerTurns,
        remainingTurns: Math.max(0, LIMITS.MAX_LEARNER_TURNS - session.learnerTurns),
        status: session.status,
        reachedTurnCap: isFinalTurn,
      };

      await store.setIdempotent(idemKey, responsePayload);
      return responsePayload;
    });

    return noStoreJson(payload);
  } catch (err) {
    return jsonError(err);
  }
}
