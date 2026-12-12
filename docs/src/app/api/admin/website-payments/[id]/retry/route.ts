/** Ghi chú tệp: mã nguồn cho src/app/api/admin/website-payments/[id]/retry/route.ts; mô tả trách nhiệm chính của module. */
import { NextRequest } from "next/server";
import { WebsitePaymentStatus } from "@prisma/client";
import { isAdminRequest, isSameOriginRequest } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { processBotOrder } from "@/lib/server/payment-service";

export const maxDuration = 300;

type RouteContext = { params: { id: string } };/** Ghi chú: xử lý request HTTP POST. */


export async function POST(request: NextRequest, { params }: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return Response.json({ message: "Yêu cầu không hợp lệ." }, { status: 403 });
  }
  if (!isAdminRequest(request)) {
    return Response.json({ message: "Cần đăng nhập admin." }, { status: 403 });
  }

  try {
    const result = await prisma.$transaction(async (transaction) => {
      const updated = await transaction.websitePayment.updateMany({
        where: {
          id: params.id,
          status: WebsitePaymentStatus.failed,
          archivedAt: null,
        },
        data: {
          status: WebsitePaymentStatus.approved,
          approvedBy: "admin",
          approvedAt: new Date(),
          botError: null,
        },
      });
      if (updated.count === 1) {
        await transaction.websitePaymentEvent.create({
          data: {
            paymentId: params.id,
            action: "retry_requested",
            fromStatus: WebsitePaymentStatus.failed,
            toStatus: WebsitePaymentStatus.approved,
            actor: "admin",
          },
        });
        return { success: true as const };
      }

      const payment = await transaction.websitePayment.findUnique({
        where: { id: params.id },
        select: { status: true },
      });
      return { success: false as const, status: payment?.status };
    });
    if (!result.success) {
      return Response.json(
        {
          message: result.status
            ? `Chỉ giao dịch failed chưa ẩn mới được thử lại (hiện tại: ${result.status}).`
            : "Không tìm thấy giao dịch.",
        },
        { status: result.status ? 409 : 404 }
      );
    }

    const payment = await processBotOrder(params.id);
    return Response.json({
      id: payment.id,
      status: payment.status,
      message:
        payment.status === WebsitePaymentStatus.completed
          ? "Đã thử lại thành công."
          : payment.status === WebsitePaymentStatus.failed
            ? "Thử lại thất bại."
            : "Đang xử lý lại đơn bot.",
    });
  } catch (error) {
    console.error("Admin retry of a website payment failed.", error);
    return Response.json({ message: "Không thể thử lại giao dịch." }, { status: 500 });
  }
}
