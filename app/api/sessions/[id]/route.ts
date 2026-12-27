import type { NextRequest } from "next/server";
import { assertSameOrigin, getRateLimitIdentifiers } from "@/lib/server/auth";
import { jsonError, noStoreJson } from "@/lib/server/errors";
import { assertBurstLimit } from "@/lib/server/quota";
import { requireOwnedSession } from "@/lib/server/session-helpers";
import { getSessionStore } from "@/lib/server/session-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const { ipHash } = getRateLimitIdentifiers(req, null);
    await assertBurstLimit(ipHash);
    const { id } = await context.params;
    const store = getSessionStore();
    try {
      await requireOwnedSession(req, id);
      await store.deleteSession(id);
    } catch {
      // Idempotent best-effort cleanup if already expired/missing
    }
    return noStoreJson({ deleted: true });
  } catch (err) {
    return jsonError(err);
  }
}
