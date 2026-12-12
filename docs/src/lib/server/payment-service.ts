/** Ghi chú tệp: mã nguồn cho src/lib/server/payment-service.ts; mô tả trách nhiệm chính của module. */
import { Prisma, WebsitePaymentStatus, type WebsitePayment } from "@prisma/client";
import { prisma } from "@/lib/server/prisma";
import {
  BotApiError,
  createBotOrder,
  getBotDns,
  getBotOrder,
} from "@/lib/server/bot-client";

const POLL_INTERVAL_MS = 5_000;
const MAX_POLL_ATTEMPTS = 36;
const MAX_POLL_DURATION_MS = 3 * 60_000;/** Ghi chú: hàm sleep thực thi một nhiệm vụ logic riêng biệt trong module. */


const sleep = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));/** Ghi chú: hàm transitionPaymentStatus thực thi một nhiệm vụ logic riêng biệt trong module. */


async function transitionPaymentStatus(
  paymentId: string,
  fromStatus: WebsitePaymentStatus,
  toStatus: WebsitePaymentStatus,
  action: string,
  changes: Prisma.WebsitePaymentUpdateManyMutationInput = {},
  note: string | null = null
): Promise<boolean> {
  return prisma.$transaction(async (transaction) => {
    const updated = await transaction.websitePayment.updateMany({
      where: { id: paymentId, status: fromStatus },
      data: { ...changes, status: toStatus },
    });
    if (updated.count !== 1) return false;

    await transaction.websitePaymentEvent.create({
      data: {
        paymentId,
        action,
        fromStatus,
        toStatus,
        note,
        actor: "system",
      },
    });
    return true;
  });
}/** Ghi chú: xử lý và chuẩn hóa dữ liệu trong normalizedStatus. */


function normalizedStatus(status: string): string {
  return status.toLowerCase().trim();
}/** Ghi chú: hàm isOrderComplete thực thi một nhiệm vụ logic riêng biệt trong module. */


function isOrderComplete(status: string): boolean {
  return ["completed", "complete", "success", "activated", "done"].includes(
    normalizedStatus(status)
  );
}/** Ghi chú: hàm isOrderFailed thực thi một nhiệm vụ logic riêng biệt trong module. */


function isOrderFailed(status: string): boolean {
  return ["failed", "error", "cancelled", "refunded"].includes(
    normalizedStatus(status)
  );
}/** Ghi chú: tải hoặc truy vấn dữ liệu cho getPayment. */


async function getPayment(paymentId: string): Promise<WebsitePayment> {
  const payment = await prisma.websitePayment.findUnique({ where: { id: paymentId } });
  if (!payment) throw new Error("Không tìm thấy giao dịch.");
  return payment;
}/** Ghi chú: hàm failProcessing thực thi một nhiệm vụ logic riêng biệt trong module. */


async function failProcessing(paymentId: string, message: string): Promise<WebsitePayment> {
  await transitionPaymentStatus(
    paymentId,
    WebsitePaymentStatus.processing,
    WebsitePaymentStatus.failed,
    "failed",
    { botError: message },
    message
  );
  return getPayment(paymentId);
}/** Ghi chú: hàm processBotOrder thực thi một nhiệm vụ logic riêng biệt trong module. */


export async function processBotOrder(paymentId: string): Promise<WebsitePayment> {
  const claimed = await transitionPaymentStatus(
    paymentId,
    WebsitePaymentStatus.approved,
    WebsitePaymentStatus.processing,
    "processing",
    { botError: null, attemptCount: { increment: 1 } }
  );
  if (!claimed) return getPayment(paymentId);

  try {
    const payment = await getPayment(paymentId);
    const createdOrder = await createBotOrder({
      username: payment.username,
      planId: payment.planId,
      idempotencyKey: payment.code,
    });

    await prisma.websitePayment.updateMany({
      where: { id: paymentId, status: WebsitePaymentStatus.processing },
      data: { botOrderCode: createdOrder.code },
    });

    let orderStatus = createdOrder.status;
    const pollDeadline = Date.now() + MAX_POLL_DURATION_MS;
    for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt += 1) {
      if (isOrderComplete(orderStatus)) {
        const dnsUrl = await getBotDns(payment.username);
        await transitionPaymentStatus(
          paymentId,
          WebsitePaymentStatus.processing,
          WebsitePaymentStatus.completed,
          "completed",
          {
            dnsUrl,
            botError: null,
          },
        );
        return getPayment(paymentId);
      }

      if (isOrderFailed(orderStatus)) {
        return failProcessing(
          paymentId,
          `Đơn bot kết thúc với trạng thái ${orderStatus}.`
        );
      }

      if (attempt + 1 < MAX_POLL_ATTEMPTS) {
        const remainingTime = pollDeadline - Date.now();
        if (remainingTime <= 0) break;
        await sleep(Math.min(POLL_INTERVAL_MS, remainingTime));
        if (Date.now() >= pollDeadline) break;
        const order = await getBotOrder(createdOrder.code);
        orderStatus = order.status;
      }
    }

    return failProcessing(paymentId, "Hết thời gian chờ kích hoạt từ API bot.");
  } catch (error) {
    if (!(error instanceof BotApiError)) {
      console.error("Unexpected error while processing a website payment.", error);
    }
    const message =
      error instanceof BotApiError
        ? error.message
        : "Lỗi nội bộ khi xử lý đơn với API bot.";
    return failProcessing(paymentId, message);
  }
}
