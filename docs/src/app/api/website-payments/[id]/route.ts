/** Ghi chú tệp: mã nguồn cho src/app/api/website-payments/[id]/route.ts; mô tả trách nhiệm chính của module. */
import { NextRequest } from "next/server";
import { isAdminRequest, isGuestOwner } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";

type RouteContext = { params: { id: string } };/** Ghi chú: xử lý request HTTP GET. */


export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const payment = await prisma.websitePayment.findUnique({
      where: { id: params.id },
    });
    if (!payment) {
      return Response.json({ message: "Không tìm thấy giao dịch." }, { status: 404 });
    }

    if (!isAdminRequest(request) && !isGuestOwner(request, payment.ownerSessionHash)) {
      return Response.json({ message: "Bạn không có quyền xem giao dịch này." }, { status: 403 });
    }

    return Response.json({
      id: payment.id,
      code: payment.code,
      status: payment.status,
      dnsUrl: payment.status === "completed" ? payment.dnsUrl : null,
      amount: payment.amount,
      planId: payment.planId,
      createdAt: payment.createdAt,
    });
  } catch (error) {
    console.error("Website payment status lookup failed.", error);
    return Response.json({ message: "Không thể đọc trạng thái giao dịch." }, { status: 500 });
  }
}
