/** Ghi chú tệp: mã nguồn cho src/lib/server/payment-service.test.ts; mô tả trách nhiệm chính của module. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  paymentStatus: "approved",
  botError: null as string | null,
  botOrderCode: null as string | null,
  attemptCount: 0,
  updateMany: vi.fn(),
  createEvent: vi.fn(),
  findUnique: vi.fn(),
  createBotOrder: vi.fn(),
  getBotOrder: vi.fn(),
  getBotDns: vi.fn(),
}));

vi.mock("@/lib/server/prisma", () => ({
  prisma: {
    $transaction: (callback: (transaction: unknown) => Promise<unknown>) =>
      callback({
        websitePayment: {
          updateMany: mocks.updateMany,
          findUnique: mocks.findUnique,
        },
        websitePaymentEvent: {
          create: mocks.createEvent,
        },
      }),
    websitePayment: {
        updateMany: mocks.updateMany,
      findUnique: mocks.findUnique,
    },
  },
}));

vi.mock("@/lib/server/bot-client", () => {  /** Ghi chú: lớp MockBotApiError đóng gói logic và trạng thái liên quan. */
  
  class MockBotApiError extends Error {
    constructor(
      message: string,
      readonly status?: number
    ) {
      super(message);
      this.name = "BotApiError";
    }
  }
  return {
    BotApiError: MockBotApiError,
    createBotOrder: mocks.createBotOrder,
    getBotOrder: mocks.getBotOrder,
    getBotDns: mocks.getBotDns,
  };
});

import { BotApiError } from "@/lib/server/bot-client";
import { processBotOrder } from "@/lib/server/payment-service";

describe("processBotOrder", () => {
  beforeEach(() => {
    mocks.paymentStatus = "approved";
    mocks.botError = null;
    mocks.botOrderCode = null;
    mocks.attemptCount = 0;
    mocks.createEvent.mockResolvedValue({});
    mocks.findUnique.mockImplementation(async () => ({
      id: "payment-1",
      code: "WEB-UNIQUE-CODE",
      username: "locket-user",
      planId: "year",
      amount: 59_000,
      transferContent: "WEBUNIQUECODE",
      ownerSessionHash: "a".repeat(64),
      status: mocks.paymentStatus,
      botOrderCode: mocks.botOrderCode,
      dnsUrl: null,
      approvedBy: "admin",
      approvedAt: new Date("2026-01-01T00:00:00.000Z"),
      botError: mocks.botError,
      note: null,
      attemptCount: mocks.attemptCount,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    }));
    mocks.updateMany.mockImplementation(
      async ({
        where,
        data,
      }: {
        where: { status?: string };
        data: {
          status?: string;
          botError?: string | null;
          botOrderCode?: string;
          attemptCount?: { increment: number };
          dnsUrl?: string;
        };
      }) => {
        if (where.status && mocks.paymentStatus !== where.status) return { count: 0 };
        if (data.status) mocks.paymentStatus = data.status;
        if ("botError" in data) mocks.botError = data.botError ?? null;
        if (data.botOrderCode) mocks.botOrderCode = data.botOrderCode;
        if (data.attemptCount) mocks.attemptCount += data.attemptCount.increment;
        return { count: 1 };
      }
    );
    mocks.createBotOrder.mockResolvedValue({
      code: "BOT-ORDER-1",
      status: "completed",
    });
    mocks.getBotOrder.mockResolvedValue({ code: "BOT-ORDER-1", status: "pending" });
    mocks.getBotDns.mockResolvedValue("https://caidat.xyz/dns/locket-user");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("uses the same payment code as the bot idempotency key on retry", async () => {
    await processBotOrder("payment-1");
    mocks.paymentStatus = "approved";
    await processBotOrder("payment-1");

    expect(mocks.createBotOrder).toHaveBeenCalledTimes(2);
    expect(mocks.createBotOrder.mock.calls.map(([input]) => input.idempotencyKey)).toEqual([
      "WEB-UNIQUE-CODE",
      "WEB-UNIQUE-CODE",
    ]);
  });

  it("marks the payment failed with a clear message when the bot wallet has insufficient funds", async () => {
    mocks.createBotOrder.mockRejectedValue(new BotApiError("Ví bot thiếu tiền.", 402));

    const result = await processBotOrder("payment-1");

    expect(result.status).toBe("failed");
    expect(result.botError).toBe("Ví bot thiếu tiền.");
  });

  it("marks an order failed when the polling window expires", async () => {
    vi.useFakeTimers();
    mocks.createBotOrder.mockResolvedValue({ code: "BOT-ORDER-1", status: "pending" });

    const processing = processBotOrder("payment-1");
    await vi.runAllTimersAsync();
    const result = await processing;

    expect(result.status).toBe("failed");
    expect(result.botError).toContain("Hết thời gian chờ");
    expect(mocks.getBotOrder).toHaveBeenCalledTimes(35);
  });
});
