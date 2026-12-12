/** Ghi chú tệp: mã nguồn cho src/app/api/website-payments/lookup/route.ts; mô tả trách nhiệm chính của module. */
import { NextRequest } from "next/server";
import { isSameOriginRequest } from "@/lib/server/auth";
import { BotApiError, lookupBotAccount } from "@/lib/server/bot-client";/** Ghi chú: xử lý request HTTP POST. */


export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return Response.json({ message: "Yêu cầu không hợp lệ." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "Dữ liệu yêu cầu không hợp lệ." }, { status: 400 });
  }

  const input =
    typeof body === "object" && body !== null && "username" in body
      ? (body as { username?: unknown }).username
      : undefined;
  if (
    typeof input !== "string" ||
    !input.trim() ||
    input.trim().length > 256 ||
    /[\u0000-\u001f\u007f]/.test(input)
  ) {
    return Response.json({ message: "Username hoặc link Locket không hợp lệ." }, { status: 400 });
  }

  try {
    return Response.json(await lookupBotAccount(input.trim()));
  } catch (error) {
    if (error instanceof BotApiError) {
      return Response.json(
        { message: error.message },
        { status: error.status && error.status < 500 ? error.status : 502 }
      );
    }
    console.error("Website payment account lookup failed.", error);
    return Response.json({ message: "Không thể kiểm tra tài khoản Locket." }, { status: 502 });
  }
}
