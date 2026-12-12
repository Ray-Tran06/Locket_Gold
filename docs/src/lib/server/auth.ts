/** Ghi chú tệp: mã nguồn cho src/lib/server/auth.ts; mô tả trách nhiệm chính của module. */
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

const ADMIN_COOKIE = "website_admin";
const GUEST_COOKIE = "website_guest";
const ADMIN_SESSION_SECONDS = 8 * 60 * 60;
const GUEST_SESSION_SECONDS = 30 * 24 * 60 * 60;/** Ghi chú: hàm sessionSecret thực thi một nhiệm vụ logic riêng biệt trong module. */


function sessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (secret) {
    if (Buffer.byteLength(secret) < 32) {
      throw new Error("ADMIN_SESSION_SECRET must contain at least 32 bytes.");
    }
    return secret;
  }

  const serverApiKey = (process.env.BOT_API_KEY || process.env.LOCKET_API_KEY)?.trim();
  if (
    process.env.NODE_ENV !== "production" &&
    serverApiKey &&
    Buffer.byteLength(serverApiKey) >= 32
  ) {
    return createHmac("sha256", serverApiKey)
      .update("locket-gold:session-signing-key:v1")
      .digest("base64url");
  }

  throw new Error("ADMIN_SESSION_SECRET must contain at least 32 bytes.");
}/** Ghi chú: hàm hasSessionSecret thực thi một nhiệm vụ logic riêng biệt trong module. */


export function hasSessionSecret(): boolean {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (secret) {
    return Buffer.byteLength(secret) >= 32;
  }
  return (
    process.env.NODE_ENV !== "production" &&
    Buffer.byteLength((process.env.BOT_API_KEY || process.env.LOCKET_API_KEY)?.trim() ?? "") >=
      32
  );
}/** Ghi chú: hàm signature thực thi một nhiệm vụ logic riêng biệt trong module. */


function signature(purpose: string, subject: string, expiresAt: number): string {
  return createHmac("sha256", sessionSecret())
    .update(`${purpose}.${subject}.${expiresAt}`)
    .digest("base64url");
}/** Ghi chú: thực hiện thao tác thay đổi dữ liệu trong createToken. */


function createToken(purpose: string, subject: string, expiresAt: number): string {
  return `${subject}.${expiresAt}.${signature(purpose, subject, expiresAt)}`;
}/** Ghi chú: hàm verifyToken thực thi một nhiệm vụ logic riêng biệt trong module. */


function verifyToken(
  token: string | undefined,
  purpose: string
): { subject: string; expiresAt: number } | null {
  if (!token) return null;
  const [subject, expiryValue, providedSignature, ...extra] = token.split(".");
  if (!subject || !expiryValue || !providedSignature || extra.length > 0) return null;

  const expiresAt = Number(expiryValue);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) return null;

  const expectedSignature = Buffer.from(signature(purpose, subject, expiresAt));
  const actualSignature = Buffer.from(providedSignature);
  if (
    expectedSignature.length !== actualSignature.length ||
    !timingSafeEqual(expectedSignature, actualSignature)
  ) {
    return null;
  }

  return { subject, expiresAt };
}/** Ghi chú: hàm readCookie thực thi một nhiệm vụ logic riêng biệt trong module. */


function readCookie(request: NextRequest, name: string): string | undefined {
  return request.cookies.get(name)?.value;
}/** Ghi chú: hàm cookieHeader thực thi một nhiệm vụ logic riêng biệt trong module. */


function cookieHeader(name: string, value: string, maxAge: number): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}/** Ghi chú: thực hiện thao tác thay đổi dữ liệu trong createGuestSession. */


export function createGuestSession(): { id: string; cookie: string } {
  const id = randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + GUEST_SESSION_SECONDS * 1000;
  return {
    id,
    cookie: cookieHeader(
      GUEST_COOKIE,
      createToken("guest", id, expiresAt),
      GUEST_SESSION_SECONDS
    ),
  };
}/** Ghi chú: tải hoặc truy vấn dữ liệu cho getGuestSessionId. */


export function getGuestSessionId(request: NextRequest): string | null {
  if (!hasSessionSecret()) return null;
  return verifyToken(readCookie(request, GUEST_COOKIE), "guest")?.subject ?? null;
}/** Ghi chú: hàm hashGuestSessionId thực thi một nhiệm vụ logic riêng biệt trong module. */


export function hashGuestSessionId(id: string): string {
  return createHash("sha256").update(id).digest("hex");
}/** Ghi chú: hàm isGuestOwner thực thi một nhiệm vụ logic riêng biệt trong module. */


export function isGuestOwner(request: NextRequest, ownerSessionHash: string): boolean {
  const id = getGuestSessionId(request);
  if (!id) return false;
  const actual = Buffer.from(hashGuestSessionId(id));
  const expected = Buffer.from(ownerSessionHash);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}/** Ghi chú: hàm matchesSecret thực thi một nhiệm vụ logic riêng biệt trong module. */


function matchesSecret(candidate: unknown, expected: string | undefined): boolean {
  if (typeof candidate !== "string" || !expected) return false;
  const expectedBytes = Buffer.from(expected);
  const candidateBytes = Buffer.from(candidate);
  return (
    expectedBytes.length === candidateBytes.length &&
    timingSafeEqual(expectedBytes, candidateBytes)
  );
}/** Ghi chú: hàm verifyAdminCredentials thực thi một nhiệm vụ logic riêng biệt trong module. */


export function verifyAdminCredentials(username: unknown, password: unknown): boolean {
  const usernameMatches = matchesSecret(username, process.env.ADMIN_USERNAME);
  const passwordMatches = matchesSecret(password, process.env.ADMIN_PASSWORD);
  return usernameMatches && passwordMatches;
}/** Ghi chú: thực hiện thao tác thay đổi dữ liệu trong createAdminCookie. */


export function createAdminCookie(): string {
  const expiresAt = Date.now() + ADMIN_SESSION_SECONDS * 1000;
  return cookieHeader(
    ADMIN_COOKIE,
    createToken("admin", "admin", expiresAt),
    ADMIN_SESSION_SECONDS
  );
}/** Ghi chú: hàm clearAdminCookie thực thi một nhiệm vụ logic riêng biệt trong module. */


export function clearAdminCookie(): string {
  return cookieHeader(ADMIN_COOKIE, "", 0);
}/** Ghi chú: hàm isAdminRequest thực thi một nhiệm vụ logic riêng biệt trong module. */


export function isAdminRequest(request: NextRequest): boolean {
  if (!hasSessionSecret()) return false;
  return verifyToken(readCookie(request, ADMIN_COOKIE), "admin")?.subject === "admin";
}/** Ghi chú: hàm isSameOriginRequest thực thi một nhiệm vụ logic riêng biệt trong module. */


export function isSameOriginRequest(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).origin === new URL(request.url).origin;
    } catch {
      return false;
    }
  }
  return request.headers.get("sec-fetch-site") === "same-origin";
}
