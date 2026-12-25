import crypto from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { getServerConfig, isSameOrigin } from "./env";
import { AppError } from "./errors";

export const GUEST_COOKIE_NAME = "fs_guest";

export function assertSameOrigin(req: NextRequest): void {
  if (!isSameOrigin(req)) {
    throw new AppError(
      403,
      "INVALID_ORIGIN",
      "Cross-origin request blocked.",
      false
    );
  }
}

export function readGuestId(req: NextRequest): string | null {
  const value = req.cookies.get(GUEST_COOKIE_NAME)?.value;
  if (!value || value.length < 16 || value.length > 128) return null;
  return value;
}

export function createGuestId(): string {
  return crypto.randomBytes(24).toString("base64url");
}

export function attachGuestCookie(res: NextResponse, guestId: string): void {
  const cfg = getServerConfig();
  res.cookies.set(GUEST_COOKIE_NAME, guestId, {
    httpOnly: true,
    sameSite: "lax",
    secure: cfg.isProduction,
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days anonymous opaque token
  });
}

export function hashIdentifier(raw: string): string {
  const cfg = getServerConfig();
  return crypto
    .createHmac("sha256", cfg.rateLimitHashSecret)
    .update(raw)
    .digest("hex")
    .slice(0, 24);
}

export function getRateLimitClientKey(
  req: NextRequest,
  guestId: string | null
): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "local";
  return hashIdentifier(`${ip}:${guestId || "anon"}`);
}
