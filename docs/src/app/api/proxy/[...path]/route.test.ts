/** Ghi chú tệp: mã nguồn cho src/app/api/proxy/[...path]/route.test.ts; mô tả trách nhiệm chính của module. */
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

import { GET } from "./route";/** Ghi chú: hàm request thực thi một nhiệm vụ logic riêng biệt trong module. */


function request(path: string) {
  return new NextRequest(`http://localhost/api/proxy/${path}`);
}

describe("public API proxy account access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isAdminRequest.mockReturnValue(true);
    mocks.isSameOriginRequest.mockReturnValue(true);
    mocks.proxyUpstreamRequest.mockResolvedValue(Response.json({}));
  });

  it("requires an admin session for account-management endpoints", async () => {
    mocks.isAdminRequest.mockReturnValue(false);

    const response = await GET(request("accounts"), { params: { path: ["accounts"] } });

    expect(response.status).toBe(403);
    expect(mocks.proxyUpstreamRequest).not.toHaveBeenCalled();
  });

  it("continues forwarding non-account public API endpoints", async () => {
    const response = await GET(request("plans"), { params: { path: ["plans"] } });

    expect(response.status).toBe(200);
    expect(mocks.proxyUpstreamRequest).toHaveBeenCalledWith(
      expect.any(NextRequest),
      ["plans"]
    );
    expect(mocks.isAdminRequest).not.toHaveBeenCalled();
  });
});
