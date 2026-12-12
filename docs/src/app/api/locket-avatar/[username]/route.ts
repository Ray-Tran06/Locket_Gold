/** Ghi chú tệp: endpoint same-origin trả ảnh đại diện công khai của Locket. */
import { fetchLocketAvatar } from "@/lib/server/locket-avatar";

export const dynamic = "force-dynamic";

/** Ghi chú: xử lý yêu cầu lấy ảnh đại diện theo username Locket. */
export async function GET(
  _request: Request,
  context: { params: { username: string } }
) {
  const username = context.params.username.trim();
  if (!username || username.length > 128 || /[\u0000-\u001f\u007f/\\]/.test(username)) {
    return Response.json({ message: "Username Locket không hợp lệ." }, { status: 400 });
  }

  try {
    return await fetchLocketAvatar(username);
  } catch (error) {
    console.error("Locket avatar fetch failed.", error);
    return Response.json({ message: "Không thể tải ảnh đại diện Locket." }, { status: 502 });
  }
}
