/** Ghi chú tệp: mã nguồn cho src/app/api/admin/website-payments/route.ts; mô tả trách nhiệm chính của module. */
import { NextRequest } from "next/server";
import { WebsitePaymentStatus } from "@prisma/client";
import { isAdminRequest } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";

const ALLOWED_STATUSES = [
  "pending",
  "approved",
  "processing",
  "completed",
  "failed",
  "rejected",
  "refunded",
] as const;/** Ghi chú: xử lý request HTTP GET. */


export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return Response.json({ message: "Cần đăng nhập admin." }, { status: 403 });
  }

  const requestedStatus = request.nextUrl.searchParams.get("status");
  if (
    requestedStatus &&
    requestedStatus !== "deleted" &&
    !ALLOWED_STATUSES.includes(requestedStatus as (typeof ALLOWED_STATUSES)[number])
  ) {
    return Response.json({ message: "Trạng thái lọc không hợp lệ." }, { status: 400 });
  }

  try {
    const payments = await prisma.websitePayment.findMany({
      where: requestedStatus === "deleted"
        ? { archivedAt: { not: null } }
        : {
            status: (requestedStatus ?? WebsitePaymentStatus.pending) as
              (typeof ALLOWED_STATUSES)[number],
            archivedAt: null,
          },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        code: true,
        username: true,
        planId: true,
        amount: true,
        transferContent: true,
        status: true,
        botOrderCode: true,
        dnsUrl: true,
        approvedBy: true,
        approvedAt: true,
        botError: true,
        note: true,
        attemptCount: true,
        archivedAt: true,
        archivedBy: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return Response.json({ items: payments });
  } catch (error) {
    console.error("Admin payment listing failed.", error);
    return Response.json({ message: "Không thể tải giao dịch." }, { status: 500 });
  }
}
