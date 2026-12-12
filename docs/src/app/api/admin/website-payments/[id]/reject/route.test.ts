/** Ghi chú tệp: mã nguồn cho src/app/api/admin/website-payments/[id]/reject/route.test.ts; mô tả trách nhiệm chính của module. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  status: "pending",
  updateMany: vi.fn(),
  findUnique: vi.fn(),
  createEvent: vi.fn(),
  transaction: vi.fn(),
  isAdminRequest: vi.fn(),
  isSameOriginRequest: vi.fn(),
}));

vi.mock("@/lib/server/prisma", () => ({
  prisma: {
    $transaction: (callback: (transaction: unknown) => Promise<unknown>) =>
      mocks.transaction(callback),
  },
}));
vi.mock("@/lib/server/auth", () => ({
  isAdminRequest: mocks.isAdminRequest,
  isSameOriginRequest: mocks.isSameOriginRequest,
}));

import { POST } from "./route";/** Ghi chú: hàm request thực thi một nhiệm vụ logic riêng biệt trong module. */


function request() {
  return new NextRequest("http://localhost/api/admin/website-payments/pay-1/reject", {
    method: "POST",
    headers: { origin: "http://localhost", "content-type": "application/json" },
    body: JSON.stringify({ note: "Không nhận được tiền." }),
  });
}

describe("POST /api/admin/website-payments/[id]/reject", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.status = "pending";
    mocks.isAdminRequest.mockReturnValue(true);
    mocks.isSameOriginRequest.mockReturnValue(true);
    mocks.updateMany.mockImplementation(async ({ where, data }: {
      where: { status: string };
      data: { status: string };
    }) => {
      if (mocks.status !== where.status) return { count: 0 };
      mocks.status = data.status;
      return { count: 1 };
    });
    mocks.findUnique.mockImplementation(async () => ({ status: mocks.status }));
    mocks.createEvent.mockResolvedValue({});
    mocks.transaction.mockImplementation(
      async (callback: (transaction: unknown) => Promise<unknown>) =>
        callback({
          websitePayment: {
            updateMany: mocks.updateMany,
            findUnique: mocks.findUnique,
          },
          websitePaymentEvent: { create: mocks.createEvent },
        })
    );
  });

  it("moves pending payments to rejected and records the reason", async () => {
    const response = await POST(request(), { params: { id: "pay-1" } });

    expect(response.status).toBe(200);
    expect(mocks.status).toBe("rejected");
    expect(mocks.createEvent).toHaveBeenCalledWith({
      data: expect.objectContaining({
        paymentId: "pay-1",
        action: "rejected",
        fromStatus: "pending",
        toStatus: "rejected",
        note: "Không nhận được tiền.",
        actor: "admin",
      }),
    });
  });

  it("does not reject or record an event for a non-pending payment", async () => {
    mocks.status = "completed";

    const response = await POST(request(), { params: { id: "pay-1" } });

    expect(response.status).toBe(409);
    expect(mocks.createEvent).not.toHaveBeenCalled();
  });
});
