/** Ghi chú tệp: mã nguồn cho src/app/api/admin/website-payments/route.test.ts; mô tả trách nhiệm chính của module. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  isAdminRequest: vi.fn(),
}));

vi.mock("@/lib/server/prisma", () => ({
  prisma: {
    websitePayment: { findMany: mocks.findMany },
  },
}));
vi.mock("@/lib/server/auth", () => ({
  isAdminRequest: mocks.isAdminRequest,
}));

import { GET } from "./route";/** Ghi chú: hàm request thực thi một nhiệm vụ logic riêng biệt trong module. */


function request(query = "") {
  return new NextRequest(`http://localhost/api/admin/website-payments${query}`);
}

describe("GET /api/admin/website-payments", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isAdminRequest.mockReturnValue(true);
    mocks.findMany.mockResolvedValue([]);
  });

  it("shows only pending payments by default", async () => {
    const response = await GET(request());

    expect(response.status).toBe(200);
    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: "pending", archivedAt: null },
      })
    );
  });

  it("keeps rejected payments available in the rejected filter", async () => {
    const response = await GET(request("?status=rejected"));

    expect(response.status).toBe(200);
    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: "rejected", archivedAt: null },
      })
    );
  });

  it("lists soft-deleted payments separately", async () => {
    const response = await GET(request("?status=deleted"));

    expect(response.status).toBe(200);
    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { archivedAt: { not: null } },
      })
    );
  });
});
