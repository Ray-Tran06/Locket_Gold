import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const port = Number(process.env.ADMIN_PORTAL_PORT || 3002);
const host = process.env.ADMIN_PORTAL_HOST || "127.0.0.1";
const backendOrigin = new URL(process.env.ADMIN_API_ORIGIN || "http://localhost:3001");
const maxBodyBytes = 20 * 1024 * 1024;
const page = await readFile(new URL("./index.html", import.meta.url));
const staticAssets = new Map([
  ["/styles.css", {
    contentType: "text/css; charset=utf-8",
    body: await readFile(new URL("./styles.css", import.meta.url)),
  }],
  ["/app.js", {
    contentType: "text/javascript; charset=utf-8",
    body: await readFile(new URL("./app.js", import.meta.url)),
  }],
]);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("ADMIN_PORTAL_PORT must be a valid TCP port.");
}
if (backendOrigin.protocol !== "http:" && backendOrigin.protocol !== "https:") {
  throw new Error("ADMIN_API_ORIGIN must use HTTP or HTTPS.");
}

function isAllowedApiPath(pathname) {
  return (
    pathname === "/api/admin/login" ||
    pathname === "/api/admin/website-payments" ||
    /^\/api\/locket-avatar\/[^/]+$/.test(pathname) ||
    /^\/api\/admin\/website-payments\/[^/]+\/(?:approve|reject|retry|delete|history)$/.test(pathname) ||
    /^\/api\/admin\/proxy\/[^/]+(?:\/[^/]+)*$/.test(pathname)
  );
}

function isAllowedMethod(pathname, method) {
  if (pathname === "/api/admin/login") return method === "POST" || method === "DELETE";
  if (pathname === "/api/admin/website-payments") return method === "GET";
  if (/^\/api\/locket-avatar\/[^/]+$/.test(pathname)) return method === "GET";
  if (pathname.endsWith("/history")) return method === "GET";
  if (pathname.startsWith("/api/admin/proxy/")) {
    return ["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method);
  }
  return method === "POST";
}

async function readBody(request) {
  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of request) {
    totalBytes += chunk.length;
    if (totalBytes > maxBodyBytes) {
      const error = new Error("Yêu cầu vượt quá giới hạn kích thước.");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function sendJson(response, statusCode, message) {
  response.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify({ message }));
}

const server = createServer(async (request, response) => {
  const requestUrl = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);

  const isPortalPage = (
    requestUrl.pathname === "/" ||
    requestUrl.pathname === "/index.html" ||
    requestUrl.pathname === "/dashboard" ||
    requestUrl.pathname === "/wallet" ||
    requestUrl.pathname === "/payments" ||
    requestUrl.pathname === "/accounts" ||
    /^\/accounts\/[^/]+$/.test(requestUrl.pathname) ||
    requestUrl.pathname === "/settings"
  );
  if (request.method === "GET" && isPortalPage) {
    response.writeHead(200, {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
    });
    response.end(page);
    return;
  }

  const staticAsset = staticAssets.get(requestUrl.pathname);
  if (request.method === "GET" && staticAsset) {
    response.writeHead(200, {
      "content-type": staticAsset.contentType,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
    });
    response.end(staticAsset.body);
    return;
  }

  if (!isAllowedApiPath(requestUrl.pathname)) {
    sendJson(response, 404, "Không tìm thấy tài nguyên.");
    return;
  }
  if (!isAllowedMethod(requestUrl.pathname, request.method || "")) {
    sendJson(response, 405, "Phương thức không được hỗ trợ.");
    return;
  }

  try {
    const body = request.method === "GET" || request.method === "HEAD"
      ? undefined
      : await readBody(request);
    const headers = new Headers({ origin: backendOrigin.origin });
    if (request.headers.cookie) headers.set("cookie", request.headers.cookie);
    if (request.headers.authorization) headers.set("authorization", request.headers.authorization);
    if (request.headers["content-type"]) {
      headers.set("content-type", request.headers["content-type"]);
    }

    const upstreamUrl = new URL(`${requestUrl.pathname}${requestUrl.search}`, backendOrigin);
    const upstream = await fetch(upstreamUrl, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const responseHeaders = {
      "content-type": upstream.headers.get("content-type") || "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    };
    const contentDisposition = upstream.headers.get("content-disposition");
    if (contentDisposition) responseHeaders["content-disposition"] = contentDisposition;
    const cookies = typeof upstream.headers.getSetCookie === "function"
      ? upstream.headers.getSetCookie()
      : [upstream.headers.get("set-cookie")].filter(Boolean);
    if (cookies.length) responseHeaders["set-cookie"] = cookies;

    response.writeHead(upstream.status, responseHeaders);
    response.end(Buffer.from(await upstream.arrayBuffer()));
  } catch (error) {
    if (error.statusCode === 413) {
      sendJson(response, 413, error.message);
      return;
    }
    console.error("Admin API proxy failed.", error instanceof Error ? error.message : "Unknown error");
    sendJson(response, 502, "Không kết nối được API website. Kiểm tra server Locket ở cổng 3001.");
  }
});

server.listen(port, host, () => {
  console.log(`Admin portal running at http://localhost:${port}`);
  console.log(`Admin API proxied to ${backendOrigin.origin}`);
});

server.on("error", (error) => {
  console.error("Admin portal failed to start.", error.message);
  process.exitCode = 1;
});
