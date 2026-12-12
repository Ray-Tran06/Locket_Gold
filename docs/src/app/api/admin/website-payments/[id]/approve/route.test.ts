/** Ghi chú tệp: mã nguồn cho src/app/api/admin/website-payments/[id]/approve/route.test.ts; mô tả trách nhiệm chính của module. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  status: "pending",
  updateMany: vi.fn(),
  createEvent: vi.fn(),
  findUnique: vi.fn(),
  transaction: vi.fn(),
  processBotOrder: vi.fn(),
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
vi.mock("@/lib/server/payment-service", () => ({
  processBotOrder: mocks.processBotOrder,
}));

import { POST } from "./route";/** Ghi chú: hàm request thực thi một nhiệm vụ logic riêng biệt trong module. */


function request() {
  return new NextRequest("http://localhost/api/admin/website-payments/pay-1/approve", {
    method: "POST",
    headers: { origin: "http://localhost", "content-type": "application/json" },
    body: "{}",
  });
}

describe("POST /api/admin/website-payments/[id]/approve", () => {
  beforeEach(() => {
    mocks.status = "pending";
    mocks.isAdminRequest.mockReturnValue(true);
    mocks.isSameOriginRequest.mockReturnValue(true);
    mocks.processBotOrder.mockResolvedValue({ id: "pay-1", status: "completed" });
    mocks.findUnique.mockImplementation(async () => ({
      id: "pay-1",
      status: mocks.status,
    }));
    mocks.updateMany.mockImplementation(async ({ where, data }: {
      where: { status: string };
      data: { status: string };
    }) => {
      await new Promise((resolve) => setTimeout(resolve, 1));
      if (mocks.status !== where.status) return { count: 0 };
      mocks.status = data.status;
      return { count: 1 };
    });
    mocks.transaction.mockImplementation(
      async (callback: (transaction: unknown) => Promise<unknown>) =>
        callback({
          websitePayment: {
            updateMany: mocks.updateMany,
            findUnique: mocks.findUnique,
          },
          websitePaymentEvent: {
            create: mocks.createEvent,
          },
        })
    );
    vi.clearAllMocks();
  });

  it("allows only one concurrent admin approval", async () => {
    const responses = await Promise.all([
      POST(request(), { params: { id: "pay-1" } }),
      POST(request(), { params: { id: "pay-1" } }),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(mocks.processBotOrder).toHaveBeenCalledTimes(1);
    expect(mocks.status).toBe("approved");
  });

  it("rejects a non-admin even when a valid-looking request is sent", async () => {
    mocks.isAdminRequest.mockReturnValue(false);

    const response = await POST(request(), { params: { id: "pay-1" } });

    expect(response.status).toBe(403);
    expect(mocks.transaction).not.toHaveBeenCalled();
    expect(mocks.processBotOrder).not.toHaveBeenCalled();
  });
});
