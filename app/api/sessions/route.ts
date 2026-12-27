import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { SCENARIOS } from "@/lib/scenarios";
import {
  assertSameOrigin,
  attachGuestCookie,
  createGuestId,
  getRateLimitIdentifiers,
  readGuestId,
} from "@/lib/server/auth";
import { getServerConfig } from "@/lib/server/env";
import { AppError, jsonError, noStoreJson } from "@/lib/server/errors";
import {
  assertBurstLimit,
  assertDemoOpenForNewSession,
} from "@/lib/server/quota";
import { getSessionStore } from "@/lib/server/session-store";
import { LIMITS } from "@/lib/shared/constants";
import { CreateSessionRequestSchema } from "@/lib/shared/schemas";
import type { ActiveSession, Turn } from "@/lib/shared/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);

    const existingGuestId = readGuestId(req);
    const guestId = existingGuestId || createGuestId();
    const { ipHash, guestHash } = getRateLimitIdentifiers(req, guestId);
    await assertBurstLimit(ipHash);

    const body = await req.json().catch(() => null);
    const parsed = CreateSessionRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        400,
        "INVALID_INPUT",
        "Invalid scenario or language selection.",
        false
      );
    }

    const { scenarioId, coachingLanguage, creationId } = parsed.data;
    const scenario = SCENARIOS[scenarioId];
    if (!scenario) {
      throw new AppError(400, "UNKNOWN_SCENARIO", "Scenario not found.", false);
    }

    const store = getSessionStore();
    const idemKey = `create:${guestId}:${creationId}`;

    const existingSessionId = await store.getIdempotent<string>(idemKey);
    if (existingSessionId) {
      const existing = await store.getSession(existingSessionId);
      if (existing && existing.ownerId === guestId) {
        const res = noStoreJson({
          sessionId: existing.id,
          scenarioId: existing.scenarioId,
          rubricVersion: existing.rubricVersion,
          coachingLanguage: existing.coachingLanguage,
          revision: existing.revision,
          learnerTurns: existing.learnerTurns,
          maxTurns: LIMITS.MAX_LEARNER_TURNS,
          turns: existing.turns,
          mode: existing.mode,
          expiresAt: existing.expiresAt,
        });
        if (!existingGuestId) attachGuestCookie(res, guestId);
        return res;
      }
    }

    await assertDemoOpenForNewSession(guestHash, ipHash);

    const cfg = getServerConfig();
    const now = new Date();
    const expires = new Date(now.getTime() + LIMITS.SESSION_TTL_SECONDS * 1000);
    const sessionId = crypto.randomUUID();
    const openingTurn: Turn = {
      id: "t0",
      speaker: "character",
      text: scenario.openingLine,
      inputType: "system",
      createdAt: now.toISOString(),
    };

    const session: ActiveSession = {
      id: sessionId,
      ownerId: guestId,
      creationId,
      scenarioId,
      rubricVersion: scenario.version,
      coachingLanguage,
      status: "active",
      revision: 0,
      learnerTurns: 0,
      turns: [openingTurn],
      createdAt: now.toISOString(),
      expiresAt: expires.toISOString(),
      mode: cfg.sarvamMode,
      counters: {
        sttCalls: 0,
        roleplayCalls: 0,
        evalCalls: 0,
        ttsCalls: 0,
        ttsChars: 0,
      },
    };

    await store.saveSession(session);
    await store.setIdempotent(idemKey, sessionId);

    const res = noStoreJson(
      {
        sessionId: session.id,
        scenarioId: session.scenarioId,
        rubricVersion: session.rubricVersion,
        coachingLanguage: session.coachingLanguage,
        revision: session.revision,
        learnerTurns: session.learnerTurns,
        maxTurns: LIMITS.MAX_LEARNER_TURNS,
        turns: session.turns,
        mode: session.mode,
        expiresAt: session.expiresAt,
      },
      201
    );
    if (!existingGuestId) attachGuestCookie(res, guestId);
    return res;
  } catch (err) {
    return jsonError(err);
  }
}
