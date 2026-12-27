import crypto from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import {
  DEV_HASH_SECRET_FALLBACK,
  getServerConfig,
  isSameOrigin,
} from "./env";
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

export function assertProductionSecretsConfigured(): void {
  const cfg = getServerConfig();
  if (cfg.isProduction && cfg.sarvamMode === "live") {
    if (
      !cfg.rateLimitHashSecret ||
      cfg.rateLimitHashSecret === DEV_HASH_SECRET_FALLBACK ||
      cfg.rateLimitHashSecret.length < 16
    ) {
      throw new AppError(
        503,
        "CONFIG_UNAVAILABLE",
        "Server rate-limit secret is not properly configured.",
        false
      );
    }
  }
}

export function hashIdentifier(raw: string): string {
  assertProductionSecretsConfigured();
  const cfg = getServerConfig();
  return crypto
    .createHmac("sha256", cfg.rateLimitHashSecret)
    .update(raw)
    .digest("hex")
    .slice(0, 24);
}

export function getClientIpAddress(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const realIp = req.headers.get("x-real-ip");
  const raw = forwarded?.split(",")[0]?.trim() || realIp?.trim() || "local";
  return raw.slice(0, 64);
}

export function getRateLimitIdentifiers(
  req: NextRequest,
  guestId: string | null
): { ipHash: string; guestHash: string } {
  const ip = getClientIpAddress(req);
  return {
    ipHash: hashIdentifier(`ip:${ip}`),
    guestHash: hashIdentifier(`guest:${ip}:${guestId || "anon"}`),
  };
}

export function getRateLimitClientKey(
  req: NextRequest,
  guestId: string | null
): string {
  return getRateLimitIdentifiers(req, guestId).guestHash;
}
