/** Ghi chú tệp: mã nguồn cho src/app/api/website-payments/route.ts; mô tả trách nhiệm chính của module. */
import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import {
  createGuestSession,
  hasSessionSecret,
  getGuestSessionId,
  hashGuestSessionId,
  isSameOriginRequest,
} from "@/lib/server/auth";
import { BotApiError, lookupBotAccount } from "@/lib/server/bot-client";
import { prisma } from "@/lib/server/prisma";
import {
  isWebsitePlanId,
  WEBSITE_PAYMENT_PLANS,
} from "@/lib/server/payment-plan-config";/** Ghi chú: hàm paymentCode thực thi một nhiệm vụ logic riêng biệt trong module. */


function paymentCode(): string {
  return `WEB-${randomBytes(8).toString("hex").toUpperCase()}`;
}/** Ghi chú: xử lý request HTTP POST. */


export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return Response.json({ message: "Yêu cầu không hợp lệ." }, { status: 403 });
  }
  if (!hasSessionSecret()) {
    return Response.json(
      { message: "Hệ thống chưa cấu hình phiên thanh toán." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "Dữ liệu yêu cầu không hợp lệ." }, { status: 400 });
  }

  const username =
    typeof body === "object" && body !== null && "username" in body
      ? (body as { username?: unknown }).username
      : undefined;
  const planId =
    typeof body === "object" && body !== null && "planId" in body
      ? (body as { planId?: unknown }).planId
      : undefined;

  if (
    typeof username !== "string" ||
    !username.trim() ||
    username.trim().length > 256 ||
    /[\u0000-\u001f\u007f]/.test(username)
  ) {
    return Response.json({ message: "Username hoặc link Locket không hợp lệ." }, { status: 400 });
  }
  if (!isWebsitePlanId(planId)) {
    return Response.json({ message: "Gói thanh toán không hợp lệ." }, { status: 400 });
  }

  const existingSessionId = getGuestSessionId(request);
  const guestSession = existingSessionId ? null : createGuestSession();
  const sessionId = existingSessionId ?? guestSession!.id;
  const ownerSessionHash = hashGuestSessionId(sessionId);

  try {
    const pendingCount = await prisma.websitePayment.count({
      where: {
        ownerSessionHash,
        status: "pending",
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
    });
    if (pendingCount >= 5) {
      return Response.json(
        { message: "Bạn đang có nhiều giao dịch chờ. Vui lòng liên hệ admin để được hỗ trợ." },
        { status: 429 }
      );
    }

    const account = await lookupBotAccount(username.trim());
    const amount = WEBSITE_PAYMENT_PLANS[planId].amount;
    const transferContent = `LOKETGOLD_${account.username}`;
    let payment;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const code = paymentCode();
      try {
        payment = await prisma.$transaction(async (transaction) => {
          const created = await transaction.websitePayment.create({
            data: {
              code,
              username: account.username,
              planId,
              amount,
              transferContent,
              ownerSessionHash,
            },
          });
          await transaction.websitePaymentEvent.create({
            data: {
              paymentId: created.id,
              action: "created",
              toStatus: created.status,
              actor: "customer",
            },
          });
          return created;
        });
        break;
      } catch (error) {
        const isUniqueConflict =
          error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
        if (!isUniqueConflict || attempt === 2) throw error;
      }
    }
    if (!payment) {
      return Response.json({ message: "Không thể tạo mã giao dịch. Vui lòng thử lại." }, { status: 503 });
    }

    const response = Response.json(
      {
        id: payment.id,
        code: payment.code,
        amount: payment.amount,
        transferContent: payment.transferContent,
        status: payment.status,
        username: payment.username,
        planId: payment.planId,
      },
      { status: 201 }
    );
    if (guestSession) response.headers.append("Set-Cookie", guestSession.cookie);
    return response;
  } catch (error) {
    if (error instanceof BotApiError) {
      return Response.json(
        { message: error.message },
        { status: error.status && error.status < 500 ? error.status : 502 }
      );
    }
    console.error("Website payment creation failed.", error);
    if (error instanceof Prisma.PrismaClientInitializationError) {
      return Response.json(
        {
          message:
            "Không kết nối được database. Kiểm tra DATABASE_URL và trạng thái PostgreSQL.",
        },
        { status: 503 }
      );
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === "P2021" || error.code === "P2022")
    ) {
      return Response.json(
        {
          message:
            "Database chưa có schema thanh toán. Hãy chạy npm run db:migrate rồi thử lại.",
        },
        { status: 503 }
      );
    }
    return Response.json({ message: "Không thể tạo giao dịch thanh toán." }, { status: 500 });
  }
}
