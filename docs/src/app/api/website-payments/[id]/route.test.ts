/** Ghi chú tệp: mã nguồn cho src/app/api/website-payments/[id]/route.test.ts; mô tả trách nhiệm chính của module. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  isAdminRequest: vi.fn(),
  isGuestOwner: vi.fn(),
}));

vi.mock("@/lib/server/prisma", () => ({
  prisma: { websitePayment: { findUnique: mocks.findUnique } },
}));
vi.mock("@/lib/server/auth", () => ({
  isAdminRequest: mocks.isAdminRequest,
  isGuestOwner: mocks.isGuestOwner,
}));

import { GET } from "./route";

describe("GET /api/website-payments/[id]", () => {
  beforeEach(() => {
    mocks.findUnique.mockResolvedValue({
      id: "payment-1",
      code: "WEB-123",
      ownerSessionHash: "owner-hash",
      status: "completed",
      dnsUrl: "https://example.test/dns",
      amount: 59_000,
      planId: "year",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      botOrderCode: "BOT-123",
      botError: null,
      approvedBy: "admin",
    });
    mocks.isAdminRequest.mockReturnValue(false);
    mocks.isGuestOwner.mockReturnValue(false);
  });

  it("denies a guest who does not own the payment", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/website-payments/payment-1"),
      { params: { id: "payment-1" } }
    );

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ message: "Bạn không có quyền xem giao dịch này." });
  });

  it("does not return internal bot identifiers to the payment owner", async () => {
    mocks.isGuestOwner.mockReturnValue(true);

    const response = await GET(
      new NextRequest("http://localhost/api/website-payments/payment-1"),
      { params: { id: "payment-1" } }
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.dnsUrl).toBe("https://example.test/dns");
    expect(body).not.toHaveProperty("botOrderCode");
    expect(body).not.toHaveProperty("botError");
    expect(body).not.toHaveProperty("approvedBy");
  });
});
