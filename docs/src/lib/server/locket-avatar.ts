/** Ghi chú tệp: lấy ảnh profile công khai của tài khoản từ trang Locket chính thức. */

export async function fetchLocketAvatar(username: string): Promise<Response> {
  const profileResponse = await fetch(
    `https://locket.cam/${encodeURIComponent(username)}`,
    {
      headers: { accept: "text/html" },
      signal: AbortSignal.timeout(5_000),
      cache: "no-store",
    }
  );
  if (!profileResponse.ok) {
    return Response.json({ message: "Không tìm thấy hồ sơ Locket." }, { status: 404 });
  }

  const html = await profileResponse.text();
  const avatarMatch = html.match(
    /https:\/\/cdn[0-9]*\.locketcamera\.com\/[^\s"'<>]*profile_pic\.webp(?:\?[^\s"'<>]+)?/i
  );
  if (!avatarMatch) {
    return Response.json({ message: "Hồ sơ Locket chưa công khai ảnh đại diện." }, { status: 404 });
  }

  const avatarUrl = avatarMatch[0].replaceAll("&amp;", "&");
  const avatarResponse = await fetch(avatarUrl, {
    signal: AbortSignal.timeout(5_000),
    cache: "no-store",
  });
  const contentType = avatarResponse.headers.get("content-type") || "";
  if (!avatarResponse.ok || !contentType.startsWith("image/")) {
    return Response.json({ message: "Không tải được ảnh đại diện Locket." }, { status: 502 });
  }

  return new Response(await avatarResponse.arrayBuffer(), {
    headers: {
      "content-type": contentType,
      "cache-control": "public, max-age=3600, stale-while-revalidate=86400",
      "x-content-type-options": "nosniff",
    },
  });
}
