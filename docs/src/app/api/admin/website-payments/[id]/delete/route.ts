/** Ghi chú tệp: mã nguồn cho src/app/api/admin/website-payments/[id]/delete/route.ts; mô tả trách nhiệm chính của module. */
import { NextRequest } from "next/server";
import { WebsitePaymentStatus } from "@prisma/client";
import { isAdminRequest, isSameOriginRequest } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";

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
      const archivedAt = new Date();
      const updated = await transaction.websitePayment.updateMany({
        where: {
          id: params.id,
          status: WebsitePaymentStatus.failed,
          archivedAt: null,
        },
        data: { archivedAt, archivedBy: "admin" },
      });
      if (updated.count === 1) {
        await transaction.websitePaymentEvent.create({
          data: {
            paymentId: params.id,
            action: "deleted",
            fromStatus: WebsitePaymentStatus.failed,
            toStatus: WebsitePaymentStatus.failed,
            note: "Admin xóa giao dịch; bản ghi được giữ để đối soát.",
            actor: "admin",
          },
        });
        return { error: null };
      }

      const payment = await transaction.websitePayment.findUnique({
        where: { id: params.id },
        select: { status: true, archivedAt: true },
      });
      if (!payment) return { error: "not_found" as const };
      if (payment.archivedAt) return { error: "already_archived" as const };
      return { error: "not_failed" as const, status: payment.status };
    });

    if (result.error === "not_found") {
      return Response.json({ message: "Không tìm thấy giao dịch." }, { status: 404 });
    }
    if (result.error === "already_archived") {
      return Response.json({ message: "Giao dịch đã được xóa khỏi danh sách." }, { status: 409 });
    }
    if (result.error === "not_failed") {
      return Response.json(
        { message: `Chỉ giao dịch thất bại mới được xóa (hiện tại: ${result.status}).` },
        { status: 409 }
      );
    }

    return Response.json({ id: params.id, deleted: true });
  } catch (error) {
    console.error("Admin deletion of a website payment failed.", error);
    return Response.json({ message: "Không thể xóa giao dịch." }, { status: 500 });
  }
}
