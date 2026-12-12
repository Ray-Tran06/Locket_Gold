/** Ghi chú tệp: mã nguồn cho src/app/api/admin/website-payments/[id]/delete/route.test.ts; mô tả trách nhiệm chính của module. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  status: "failed",
  archivedAt: null as Date | null,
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
  return new NextRequest("http://localhost/api/admin/website-payments/pay-1/delete", {
    method: "POST",
    headers: { origin: "http://localhost" },
  });
}

describe("POST /api/admin/website-payments/[id]/delete", () => {
  beforeEach(() => {
    mocks.status = "failed";
    mocks.archivedAt = null;
    mocks.isAdminRequest.mockReturnValue(true);
    mocks.isSameOriginRequest.mockReturnValue(true);
    mocks.updateMany.mockImplementation(async ({ where, data }: {
      where: { status: string; archivedAt: null };
      data: { archivedAt: Date };
    }) => {
      if (mocks.status !== where.status || mocks.archivedAt !== where.archivedAt) {
        return { count: 0 };
      }
      mocks.archivedAt = data.archivedAt;
      return { count: 1 };
    });
    mocks.findUnique.mockImplementation(async () => ({
      status: mocks.status,
      archivedAt: mocks.archivedAt,
    }));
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
    vi.clearAllMocks();
  });

  it("moves failed payments to the deleted list without deleting them", async () => {
    const response = await POST(request(), { params: { id: "pay-1" } });

    expect(response.status).toBe(200);
    expect(mocks.archivedAt).toBeInstanceOf(Date);
    expect(mocks.createEvent).toHaveBeenCalledWith({
      data: expect.objectContaining({
        paymentId: "pay-1",
        action: "deleted",
        actor: "admin",
      }),
    });
  });

  it("refuses to delete payments that are not failed", async () => {
    mocks.status = "pending";

    const response = await POST(request(), { params: { id: "pay-1" } });

    expect(response.status).toBe(409);
    expect(mocks.createEvent).not.toHaveBeenCalled();
  });
});
