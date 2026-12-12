/** Ghi chú tệp: mã nguồn cho src/app/api/admin/proxy/[...path]/route.ts; mô tả trách nhiệm chính của module. */
import { NextRequest } from "next/server";
import { isAdminRequest, isSameOriginRequest } from "@/lib/server/auth";
import { proxyUpstreamRequest } from "@/lib/server/upstream-proxy";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: {
    path: string[];
  };
};/** Ghi chú: xử lý sự kiện liên quan đến handleProxy. */


async function handleProxy(request: NextRequest, context: RouteContext) {
  if (!isAdminRequest(request)) {
    return Response.json({ message: "Cần đăng nhập admin." }, { status: 403 });
  }
  if (request.method !== "GET" && !isSameOriginRequest(request)) {
    return Response.json({ message: "Yêu cầu không cùng nguồn." }, { status: 403 });
  }
  return proxyUpstreamRequest(request, context.params.path);
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
