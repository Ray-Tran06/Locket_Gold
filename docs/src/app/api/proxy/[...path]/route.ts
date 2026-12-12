/** Ghi chú tệp: mã nguồn cho src/app/api/proxy/[...path]/route.ts; mô tả trách nhiệm chính của module. */
import { NextRequest } from "next/server";
import { isAdminRequest, isSameOriginRequest } from "@/lib/server/auth";
import { proxyUpstreamRequest } from "@/lib/server/upstream-proxy";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: {
    path: string[];
  };
};/** Ghi chú: hàm proxyRequest thực thi một nhiệm vụ logic riêng biệt trong module. */


async function proxyRequest(request: NextRequest, context: RouteContext) {
  if (context.params.path[0] === "accounts") {
    if (!isAdminRequest(request)) {
      return Response.json({ message: "Cần đăng nhập admin." }, { status: 403 });
    }
    if (request.method !== "GET" && !isSameOriginRequest(request)) {
      return Response.json({ message: "Yêu cầu không cùng nguồn." }, { status: 403 });
    }
  }
  return proxyUpstreamRequest(request, context.params.path);
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
