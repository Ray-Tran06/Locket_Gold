/** Ghi chú tệp: mã nguồn cho src/app/api/admin/website-payments/[id]/reject/route.ts; mô tả trách nhiệm chính của module. */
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

  let note: string;
  try {
    const body: unknown = await request.json();
    const value =
      typeof body === "object" && body !== null && "note" in body
        ? (body as { note?: unknown }).note
        : undefined;
    if (typeof value !== "string" || !value.trim() || value.length > 1000) {
      return Response.json({ message: "Cần ghi lý do từ chối (tối đa 1000 ký tự)." }, { status: 400 });
    }
    note = value.trim();
  } catch {
    return Response.json({ message: "Dữ liệu yêu cầu không hợp lệ." }, { status: 400 });
  }

  try {
    const result = await prisma.$transaction(async (transaction) => {
      const updated = await transaction.websitePayment.updateMany({
        where: { id: params.id, status: WebsitePaymentStatus.pending },
        data: { status: WebsitePaymentStatus.rejected, note },
      });
      if (updated.count === 1) {
        await transaction.websitePaymentEvent.create({
          data: {
            paymentId: params.id,
            action: "rejected",
            fromStatus: WebsitePaymentStatus.pending,
            toStatus: WebsitePaymentStatus.rejected,
            note,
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
            ? `Không thể từ chối trạng thái ${result.status}.`
            : "Không tìm thấy giao dịch.",
        },
        { status: result.status ? 409 : 404 }
      );
    }
    return Response.json({ id: params.id, status: WebsitePaymentStatus.rejected });
  } catch (error) {
    console.error("Admin rejection of a website payment failed.", error);
    return Response.json({ message: "Không thể từ chối giao dịch." }, { status: 500 });
  }
}
