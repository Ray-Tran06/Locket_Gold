/** Ghi chú tệp: mã nguồn cho src/app/api/admin/website-payments/[id]/approve/route.ts; mô tả trách nhiệm chính của module. */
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

  let note: string | null = null;
  try {
    const body: unknown = await request.json();
    if (typeof body === "object" && body !== null && "note" in body) {
      const value = (body as { note?: unknown }).note;
      if (typeof value !== "string" || value.length > 1000) {
        return Response.json({ message: "Ghi chú không hợp lệ." }, { status: 400 });
      }
      note = value.trim() || null;
    }
  } catch {
    return Response.json({ message: "Dữ liệu yêu cầu không hợp lệ." }, { status: 400 });
  }

  try {
    const result = await prisma.$transaction(async (transaction) => {
      const updated = await transaction.websitePayment.updateMany({
        where: { id: params.id, status: WebsitePaymentStatus.pending },
        data: {
          status: WebsitePaymentStatus.approved,
          approvedBy: "admin",
          approvedAt: new Date(),
          note,
        },
      });

      if (updated.count !== 1) {
        const existing = await transaction.websitePayment.findUnique({
          where: { id: params.id },
          select: { id: true, status: true },
        });
        if (!existing) return { error: "not_found" as const };
        return { error: "conflict" as const, status: existing.status };
      }
      await transaction.websitePaymentEvent.create({
        data: {
          paymentId: params.id,
          action: "approved",
          fromStatus: WebsitePaymentStatus.pending,
          toStatus: WebsitePaymentStatus.approved,
          note,
          actor: "admin",
        },
      });
      return { error: null };
    });

    if (result.error === "not_found") {
      return Response.json({ message: "Không tìm thấy giao dịch." }, { status: 404 });
    }
    if (result.error === "conflict") {
      return Response.json(
        { message: `Không thể duyệt giao dịch ở trạng thái ${result.status}.` },
        { status: 409 }
      );
    }

    const payment = await processBotOrder(params.id);
    return Response.json({
      id: payment.id,
      status: payment.status,
      message:
        payment.status === WebsitePaymentStatus.completed
          ? "Đã duyệt thanh toán, tạo đơn bot và lấy DNS thành công."
          : payment.status === WebsitePaymentStatus.failed
            ? "Đã duyệt thanh toán nhưng xử lý bot thất bại."
            : "Đã duyệt thanh toán và đang xử lý đơn bot.",
    });
  } catch (error) {
    console.error("Admin approval of a website payment failed.", error);
    return Response.json({ message: "Không thể duyệt giao dịch." }, { status: 500 });
  }
}
