/** Ghi chú tệp: mã nguồn cho src/app/api/admin/proxy/[...path]/route.test.ts; mô tả trách nhiệm chính của module. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  isAdminRequest: vi.fn(),
  isSameOriginRequest: vi.fn(),
  proxyUpstreamRequest: vi.fn(),
}));

vi.mock("@/lib/server/auth", () => ({
  isAdminRequest: mocks.isAdminRequest,
  isSameOriginRequest: mocks.isSameOriginRequest,
}));
vi.mock("@/lib/server/upstream-proxy", () => ({
  proxyUpstreamRequest: mocks.proxyUpstreamRequest,
}));

import { GET, POST } from "./route";/** Ghi chú: hàm request thực thi một nhiệm vụ logic riêng biệt trong module. */


function request(method = "GET") {
  return new NextRequest("http://localhost/api/admin/proxy/accounts", {
    method,
    headers: method === "GET" ? {} : { origin: "http://localhost" },
  });
}

describe("admin upstream proxy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isAdminRequest.mockReturnValue(true);
    mocks.isSameOriginRequest.mockReturnValue(true);
    mocks.proxyUpstreamRequest.mockResolvedValue(Response.json({ items: [] }));
  });

  it("requires an admin session", async () => {
    mocks.isAdminRequest.mockReturnValue(false);

    const response = await GET(request(), { params: { path: ["accounts"] } });

    expect(response.status).toBe(403);
    expect(mocks.proxyUpstreamRequest).not.toHaveBeenCalled();
  });

  it("rejects cross-origin writes", async () => {
    mocks.isSameOriginRequest.mockReturnValue(false);

    const response = await POST(request("POST"), { params: { path: ["accounts"] } });

    expect(response.status).toBe(403);
    expect(mocks.proxyUpstreamRequest).not.toHaveBeenCalled();
  });

  it("forwards admin-authorized requests to the configured API", async () => {
    const response = await GET(request(), { params: { path: ["accounts"] } });

    expect(response.status).toBe(200);
    expect(mocks.proxyUpstreamRequest).toHaveBeenCalledWith(
      expect.any(NextRequest),
      ["accounts"]
    );
  });
});
