/** Ghi chú tệp: mã nguồn cho src/app/api/website-payments/route.test.ts; mô tả trách nhiệm chính của module. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";

const mocks = vi.hoisted(() => ({
  count: vi.fn(),
  create: vi.fn(),
  createEvent: vi.fn(),
  lookupBotAccount: vi.fn(),
  createGuestSession: vi.fn(),
  getGuestSessionId: vi.fn(),
  hashGuestSessionId: vi.fn(),
  hasSessionSecret: vi.fn(),
  isSameOriginRequest: vi.fn(),
}));

vi.mock("@/lib/server/prisma", () => ({
  prisma: {
    $transaction: (callback: (transaction: unknown) => Promise<unknown>) =>
      callback({
        websitePayment: { create: mocks.create },
        websitePaymentEvent: { create: mocks.createEvent },
      }),
    websitePayment: {
      count: mocks.count,
      create: mocks.create,
    },
  },
}));
vi.mock("@/lib/server/auth", () => ({
  createGuestSession: mocks.createGuestSession,
  getGuestSessionId: mocks.getGuestSessionId,
  hashGuestSessionId: mocks.hashGuestSessionId,
  hasSessionSecret: mocks.hasSessionSecret,
  isSameOriginRequest: mocks.isSameOriginRequest,
}));
vi.mock("@/lib/server/bot-client", () => ({
  BotApiError: class BotApiError extends Error {
    constructor(
      message: string,
      readonly status?: number
    ) {
      super(message);
    }
  },
  lookupBotAccount: mocks.lookupBotAccount,
}));

import { POST } from "./route";/** Ghi chú: hàm request thực thi một nhiệm vụ logic riêng biệt trong module. */


function request(body: unknown) {
  return new NextRequest("http://localhost/api/website-payments", {
    method: "POST",
    headers: { origin: "http://localhost", "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/website-payments", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.count.mockResolvedValue(0);
    mocks.create.mockResolvedValue({
      id: "payment-1",
      code: "WEB-0123456789ABCDEF",
      amount: 59_000,
      transferContent: "LOKETGOLD_tnz_daw",
      status: "pending",
      username: "tnz_daw",
      planId: "year",
    });
    mocks.createEvent.mockResolvedValue({});
    mocks.lookupBotAccount.mockResolvedValue({ username: "tnz_daw" });
    mocks.createGuestSession.mockReturnValue({
      id: "guest-session",
      cookie: "website_guest=signed-cookie; HttpOnly",
    });
    mocks.getGuestSessionId.mockReturnValue(null);
    mocks.hashGuestSessionId.mockReturnValue("a".repeat(64));
    mocks.hasSessionSecret.mockReturnValue(true);
    mocks.isSameOriginRequest.mockReturnValue(true);
  });

  it("creates a pending payment using the server-side price and returns the guest cookie", async () => {
    const response = await POST(
      request({ username: "tnz_daw", planId: "year", amount: 1 }),
    );
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body).toMatchObject({
      id: "payment-1",
      amount: 59_000,
      transferContent: "LOKETGOLD_tnz_daw",
      status: "pending",
    });
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          username: "tnz_daw",
          planId: "year",
          amount: 59_000,
          transferContent: "LOKETGOLD_tnz_daw",
          ownerSessionHash: "a".repeat(64),
        }),
      })
    );
    expect(mocks.createEvent).toHaveBeenCalledWith({
      data: {
        paymentId: "payment-1",
        action: "created",
        toStatus: "pending",
        actor: "customer",
      },
    });
    expect(response.headers.get("set-cookie")).toContain("website_guest=signed-cookie");
  });

  it("returns an actionable error when the payment table has not been migrated", async () => {
    mocks.count.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Missing payment table", {
        code: "P2021",
        clientVersion: "6.19.3",
      })
    );

    const response = await POST(request({ username: "tnz_daw", planId: "year" }));
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.message).toContain("npm run db:migrate");
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
