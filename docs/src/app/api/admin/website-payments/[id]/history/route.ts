/** Ghi chú tệp: mã nguồn cho src/app/api/admin/website-payments/[id]/history/route.ts; mô tả trách nhiệm chính của module. */
import { NextRequest } from "next/server";
import { isAdminRequest } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";

type RouteContext = { params: { id: string } };/** Ghi chú: xử lý request HTTP GET. */


export async function GET(request: NextRequest, { params }: RouteContext) {
  if (!isAdminRequest(request)) {
    return Response.json({ message: "Cần đăng nhập admin." }, { status: 403 });
  }

  try {
    const payment = await prisma.websitePayment.findUnique({
      where: { id: params.id },
      select: { id: true },
    });
    if (!payment) {
      return Response.json({ message: "Không tìm thấy giao dịch." }, { status: 404 });
    }

    const items = await prisma.websitePaymentEvent.findMany({
      where: { paymentId: params.id },
      orderBy: { createdAt: "asc" },
      select: {
        action: true,
        fromStatus: true,
        toStatus: true,
        note: true,
        actor: true,
        createdAt: true,
      },
    });
    return Response.json({ items });
  } catch (error) {
    console.error("Admin payment history lookup failed.", error);
    return Response.json({ message: "Không thể tải lịch sử giao dịch." }, { status: 500 });
  }
}
