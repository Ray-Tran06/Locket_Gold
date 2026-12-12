/** Ghi chú tệp: mã nguồn cho src/lib/server/auth.test.ts; mô tả trách nhiệm chính của module. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import {
  createGuestSession,
  getGuestSessionId,
  hasSessionSecret,
  verifyAdminCredentials,
} from "@/lib/server/auth";

const originalAdminSecret = process.env.ADMIN_SESSION_SECRET;
const originalAdminUsername = process.env.ADMIN_USERNAME;
const originalAdminPassword = process.env.ADMIN_PASSWORD;
const originalBotApiKey = process.env.BOT_API_KEY;
const originalLocketApiKey = process.env.LOCKET_API_KEY;

afterEach(() => {
  vi.unstubAllEnvs();
  if (originalAdminSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
  else process.env.ADMIN_SESSION_SECRET = originalAdminSecret;
  if (originalAdminUsername === undefined) delete process.env.ADMIN_USERNAME;
  else process.env.ADMIN_USERNAME = originalAdminUsername;
  if (originalAdminPassword === undefined) delete process.env.ADMIN_PASSWORD;
  else process.env.ADMIN_PASSWORD = originalAdminPassword;
  if (originalBotApiKey === undefined) delete process.env.BOT_API_KEY;
  else process.env.BOT_API_KEY = originalBotApiKey;
  if (originalLocketApiKey === undefined) delete process.env.LOCKET_API_KEY;
  else process.env.LOCKET_API_KEY = originalLocketApiKey;
});

describe("admin credential validation", () => {
  it("accepts only the configured username and password", () => {
    vi.stubEnv("ADMIN_USERNAME", "admin-user");
    vi.stubEnv("ADMIN_PASSWORD", "long-test-password");

    expect(verifyAdminCredentials("admin-user", "long-test-password")).toBe(true);
    expect(verifyAdminCredentials("other-user", "long-test-password")).toBe(false);
    expect(verifyAdminCredentials("admin-user", "wrong-password")).toBe(false);
  });
});

describe("guest session signing configuration", () => {
  it("uses a stable server-side API key fallback in development", () => {
    delete process.env.ADMIN_SESSION_SECRET;
    delete process.env.BOT_API_KEY;
    process.env.LOCKET_API_KEY = "server-side-test-key-with-at-least-32-bytes";
    vi.stubEnv("NODE_ENV", "development");

    const session = createGuestSession();
    const request = new NextRequest("http://localhost/api/website-payments", {
      headers: { cookie: session.cookie.split(";")[0] },
    });

    expect(hasSessionSecret()).toBe(true);
    expect(getGuestSessionId(request)).toBe(session.id);
  });

  it("requires a dedicated session secret in production", () => {
    delete process.env.ADMIN_SESSION_SECRET;
    process.env.LOCKET_API_KEY = "server-side-test-key-with-at-least-32-bytes";
    vi.stubEnv("NODE_ENV", "production");

    expect(hasSessionSecret()).toBe(false);
  });
});
