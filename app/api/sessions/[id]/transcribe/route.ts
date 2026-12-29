import type { NextRequest } from "next/server";
import { assertSameOrigin, getRateLimitIdentifiers } from "@/lib/server/auth";
import { AppError, jsonError, noStoreJson } from "@/lib/server/errors";
import {
  assertBurstLimit,
  recordUsage,
  reserveSessionCall,
} from "@/lib/server/quota";
import { getSarvamAdapter } from "@/lib/server/sarvam";
import {
  detectAudioMimeFromBytes,
  normalizeAudioMimeType,
  requireOwnedSession,
  withSessionLock,
} from "@/lib/server/session-helpers";
import { getSessionStore } from "@/lib/server/session-store";
import { ALLOWED_AUDIO_EXTENSIONS, LIMITS } from "@/lib/shared/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

function pickSafeFilename(original: string, mime: string): string {
  const extMatch = original.toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = extMatch?.[1];
  if (ext && ALLOWED_AUDIO_EXTENSIONS.has(ext)) {
    return `reply.${ext}`;
  }
  if (mime.includes("mp4") || mime.includes("m4a")) return "reply.mp4";
  if (mime.includes("wav")) return "reply.wav";
  if (mime.includes("ogg")) return "reply.ogg";
  if (mime.includes("mpeg") || mime.includes("mp3")) return "reply.mp3";
  return "reply.webm";
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const { ipHash } = getRateLimitIdentifiers(req, null);
    await assertBurstLimit(ipHash);
    const { id } = await context.params;
    const initial = await requireOwnedSession(req, id);

    if (initial.status !== "active") {
      throw new AppError(
        409,
        "SESSION_NOT_ACTIVE",
        "This practice session is no longer accepting new replies.",
        false
      );
    }

    const formData = await req.formData().catch(() => null);
    if (!formData) {
      throw new AppError(400, "INVALID_MULTIPART", "Audio upload is invalid.", false);
    }

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof Blob)) {
      throw new AppError(400, "MISSING_AUDIO", "No audio file was provided.", false);
    }

    if (fileEntry.size === 0) {
      throw new AppError(400, "EMPTY_AUDIO", "Recorded audio was empty.", true);
    }

    if (fileEntry.size > LIMITS.MAX_AUDIO_UPLOAD_BYTES) {
      throw new AppError(
        413,
        "AUDIO_TOO_LARGE",
        "Audio clip is too large (max 2 MB / 25 seconds).",
        false
      );
    }

    const rawBytes = new Uint8Array(await fileEntry.arrayBuffer());
    const detectedMime = detectAudioMimeFromBytes(rawBytes);
    if (!detectedMime) {
      throw new AppError(
        400,
        "UNSUPPORTED_AUDIO",
        "Unsupported audio format. Please try recording again or type your reply.",
        false
      );
    }

    const durationRaw = Number(formData.get("durationSeconds") || "8");
    const estimatedSeconds = Math.min(
      LIMITS.PROVIDER_MAX_AUDIO_SECONDS,
      Math.max(1, Number.isFinite(durationRaw) ? durationRaw : 8)
    );
    // Prefer magic-byte detected container type and strip ";codecs=..." parameters
    const mimeType = detectedMime || normalizeAudioMimeType(fileEntry.type, rawBytes);
    const originalName =
      "name" in fileEntry && typeof fileEntry.name === "string"
        ? fileEntry.name
        : "reply.webm";
    const filename = pickSafeFilename(originalName, mimeType);

    const result = await withSessionLock(id, async () => {
      const store = getSessionStore();
      const session = await requireOwnedSession(req, id);
      if (session.status !== "active") {
        throw new AppError(
          409,
          "SESSION_NOT_ACTIVE",
          "This practice session is no longer accepting new replies.",
          false
        );
      }

      await reserveSessionCall(session, "stt");
      await store.saveSession(session);
      await recordUsage({ sttCalls: 1 });

      const adapter = getSarvamAdapter();
      const stt = await adapter.transcribeAudio({
        file: new Blob([rawBytes], { type: mimeType }),
        filename,
        mimeType,
        estimatedSeconds,
      });

      await recordUsage({
        sttSeconds: stt.estimatedSeconds,
      });

      return stt;
    });

    return noStoreJson({
      transcript: result.transcript,
      detectedLanguage: result.detectedLanguage,
      requestId: result.requestId,
    });
  } catch (err) {
    return jsonError(err);
  }
}
