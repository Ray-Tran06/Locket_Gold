/** Ghi chú tệp: mã nguồn cho src/app/api/admin/website-payments/[id]/history/route.test.ts; mô tả trách nhiệm chính của module. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  findPayment: vi.fn(),
  findEvents: vi.fn(),
  isAdminRequest: vi.fn(),
}));

vi.mock("@/lib/server/prisma", () => ({
  prisma: {
    websitePayment: { findUnique: mocks.findPayment },
    websitePaymentEvent: { findMany: mocks.findEvents },
  },
}));
vi.mock("@/lib/server/auth", () => ({
  isAdminRequest: mocks.isAdminRequest,
}));

import { GET } from "./route";/** Ghi chú: hàm request thực thi một nhiệm vụ logic riêng biệt trong module. */


function request() {
  return new NextRequest("http://localhost/api/admin/website-payments/pay-1/history");
}

describe("GET /api/admin/website-payments/[id]/history", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isAdminRequest.mockReturnValue(true);
    mocks.findPayment.mockResolvedValue({ id: "pay-1" });
    mocks.findEvents.mockResolvedValue([{ action: "created", toStatus: "pending" }]);
  });

  it("returns payment events to an authenticated admin", async () => {
    const response = await GET(request(), { params: { id: "pay-1" } });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.items).toEqual([{ action: "created", toStatus: "pending" }]);
    expect(mocks.findEvents).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { paymentId: "pay-1" },
        orderBy: { createdAt: "asc" },
      })
    );
  });

  it("denies unauthenticated requests", async () => {
    mocks.isAdminRequest.mockReturnValue(false);

    const response = await GET(request(), { params: { id: "pay-1" } });

    expect(response.status).toBe(403);
    expect(mocks.findPayment).not.toHaveBeenCalled();
  });
});
