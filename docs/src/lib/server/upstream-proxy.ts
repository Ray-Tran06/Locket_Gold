/** Ghi chú tệp: mã nguồn cho src/lib/server/upstream-proxy.ts; mô tả trách nhiệm chính của module. */
/** Ghi chú: hàm proxyUpstreamRequest thực thi một nhiệm vụ logic riêng biệt trong module. */
export async function proxyUpstreamRequest(
  request: Request,
  pathSegments: string[]
): Promise<Response> {
  if (!pathSegments.length || pathSegments.some((segment) => segment === "." || segment === "..")) {
    return Response.json({ message: "Invalid API path." }, { status: 400 });
  }

  const configuredBaseUrl =
    process.env.NEXT_PUBLIC_API_BASE_URL || "https://caidat.xyz/api/v1";
  let upstreamUrl: URL;
  try {
    const baseUrl = new URL(configuredBaseUrl);
    if (baseUrl.protocol !== "https:" && baseUrl.protocol !== "http:") {
      return Response.json({ message: "Invalid API URL configuration." }, { status: 500 });
    }

    const path = pathSegments.map(encodeURIComponent).join("/");
    upstreamUrl = new URL(
      `${baseUrl.toString().replace(/\/+$/, "")}/${path}${new URL(request.url).search}`
    );
  } catch {
    return Response.json({ message: "Invalid API URL configuration." }, { status: 500 });
  }

  const headers = new Headers();
  for (const name of ["accept", "content-type", "idempotency-key"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const configuredApiKey = process.env.LOCKET_API_KEY?.trim();
  const authorization = configuredApiKey
    ? `Bearer ${configuredApiKey}`
    : request.headers.get("authorization");
  if (authorization) headers.set("authorization", authorization);

  try {
    const upstreamResponse = await fetch(upstreamUrl, {
      method: request.method,
      headers,
      body: request.method === "GET" || request.method === "HEAD"
        ? undefined
        : await request.arrayBuffer(),
      cache: "no-store",
      redirect: "follow",
    });

    const responseHeaders = new Headers();
    for (const name of ["content-type", "content-disposition", "cache-control", "retry-after", "www-authenticate"]) {
      const value = upstreamResponse.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }

    const body =
      request.method === "HEAD" || upstreamResponse.status === 204 || upstreamResponse.status === 304
        ? null
        : await upstreamResponse.arrayBuffer();

    return new Response(body, {
      status: upstreamResponse.status,
      headers: responseHeaders,
    });
  } catch {
    return Response.json({ message: "Unable to reach the upstream API." }, { status: 502 });
  }
}
