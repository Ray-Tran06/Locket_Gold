/** Ghi chú tệp: mã nguồn cho src/app/api/admin/login/route.ts; mô tả trách nhiệm chính của module. */
import { NextRequest } from "next/server";
import {
  clearAdminCookie,
  createAdminCookie,
  hasSessionSecret,
  isSameOriginRequest,
  verifyAdminCredentials,
} from "@/lib/server/auth";/** Ghi chú: xử lý request HTTP POST. */


export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return Response.json({ message: "Yêu cầu không hợp lệ." }, { status: 403 });
  }
  if (
    !process.env.ADMIN_USERNAME ||
    !process.env.ADMIN_PASSWORD ||
    !hasSessionSecret()
  ) {
    return Response.json({ message: "Chưa cấu hình đăng nhập admin." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "Dữ liệu đăng nhập không hợp lệ." }, { status: 400 });
  }

  const credentials =
    typeof body === "object" && body !== null
      ? body as { username?: unknown; password?: unknown }
      : undefined;
  if (!verifyAdminCredentials(credentials?.username, credentials?.password)) {
    return Response.json({ message: "Tên tài khoản hoặc mật khẩu admin không đúng." }, { status: 401 });
  }

  const response = Response.json({ authenticated: true });
  response.headers.append("Set-Cookie", createAdminCookie());
  return response;
}/** Ghi chú: xử lý request HTTP DELETE. */


export async function DELETE(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return Response.json({ message: "Yêu cầu không hợp lệ." }, { status: 403 });
  }
  const response = Response.json({ authenticated: false });
  response.headers.append("Set-Cookie", clearAdminCookie());
  return response;
}
