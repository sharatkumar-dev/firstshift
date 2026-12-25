import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import type { ActiveSession } from "@/lib/shared/types";
import { readGuestId } from "./auth";
import { AppError } from "./errors";
import { getSessionStore } from "./session-store";

export async function requireOwnedSession(
  req: NextRequest,
  sessionId: string
): Promise<ActiveSession> {
  const guestId = readGuestId(req);
  if (!guestId) {
    throw new AppError(
      403,
      "SESSION_UNAUTHORIZED",
      "Session ownership cookie is missing.",
      false
    );
  }

  const store = getSessionStore();
  const session = await store.getSession(sessionId);
  if (!session) {
    throw new AppError(
      410,
      "SESSION_EXPIRED",
      "This practice session has expired or was cleared. Please start a new attempt.",
      false
    );
  }

  if (session.ownerId !== guestId) {
    throw new AppError(
      403,
      "SESSION_UNAUTHORIZED",
      "You do not have access to this practice session.",
      false
    );
  }

  return session;
}

export async function withSessionLock<T>(
  sessionId: string,
  fn: () => Promise<T>
): Promise<T> {
  const store = getSessionStore();
  const token = crypto.randomBytes(12).toString("hex");
  const acquired = await store.acquireLock(sessionId, token);
  if (!acquired) {
    throw new AppError(
      409,
      "SESSION_BUSY",
      "Another action is still processing for this session. Please wait a moment.",
      true
    );
  }

  try {
    return await fn();
  } finally {
    await store.releaseLock(sessionId, token);
  }
}

export function isValidAudioSignature(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  // WebM/EBML: 1A 45 DF A3
  if (
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  ) {
    return true;
  }
  // WAV/RIFF: 52 49 46 46
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46
  ) {
    return true;
  }
  // OGG: 4F 67 67 53
  if (
    bytes[0] === 0x4f &&
    bytes[1] === 0x67 &&
    bytes[2] === 0x67 &&
    bytes[3] === 0x53
  ) {
    return true;
  }
  // MP3: ID3 or MPEG sync word (0xFF 0xE0+)
  if (
    (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
    (bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0)
  ) {
    return true;
  }
  // MP4 / M4A: "ftyp" at offset 4
  if (
    bytes.length >= 8 &&
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    return true;
  }
  return false;
}
