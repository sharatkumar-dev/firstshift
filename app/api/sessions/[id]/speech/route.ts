import { NextResponse, type NextRequest } from "next/server";
import { assertSameOrigin, getRateLimitIdentifiers } from "@/lib/server/auth";
import { AppError, jsonError } from "@/lib/server/errors";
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
import { SpeechRequestSchema } from "@/lib/shared/schemas";
import type { Language } from "@/lib/shared/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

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
    const parsed = SpeechRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        400,
        "INVALID_INPUT",
        "Invalid speech request.",
        false
      );
    }

    const { target, turnId, languageCode } = parsed.data;

    const audioResult = await withSessionLock(id, async () => {
      const store = getSessionStore();
      const session = await requireOwnedSession(req, id);

      let textToSpeak = "";
      let spokenLang: Language = "en-IN";

      if (target === "turn") {
        if (!turnId) {
          throw new AppError(400, "MISSING_TURN_ID", "Turn ID is required.", false);
        }
        const turn = session.turns.find(
          (t) => t.id === turnId && t.speaker === "character"
        );
        if (!turn) {
          throw new AppError(404, "TURN_NOT_FOUND", "Character line not found.", false);
        }
        textToSpeak = turn.text;
        spokenLang = "en-IN";
      } else {
        if (!session.assessment) {
          throw new AppError(
            404,
            "ASSESSMENT_NOT_FOUND",
            "Coaching summary is not ready yet.",
            false
          );
        }
        textToSpeak = session.assessment.spokenSummary;
        spokenLang = languageCode || session.coachingLanguage;
      }

      await reserveSessionCall(session, "tts", textToSpeak.length);
      await store.saveSession(session);
      await recordUsage({ ttsCalls: 1 });

      const adapter = getSarvamAdapter();
      const tts = await adapter.synthesizeSpeech({
        text: textToSpeak,
        languageCode: spokenLang,
      });

      await recordUsage({
        ttsChars: tts.charCount,
      });

      return tts;
    });

    return new NextResponse(new Uint8Array(audioResult.audioBuffer), {
      status: 200,
      headers: {
        "Content-Type": audioResult.contentType,
        "Cache-Control": "no-store",
        "Content-Length": String(audioResult.audioBuffer.byteLength),
      },
    });
  } catch (err) {
    return jsonError(err);
  }
}
