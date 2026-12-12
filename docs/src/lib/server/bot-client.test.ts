/** Ghi chú tệp: mã nguồn cho src/lib/server/bot-client.test.ts; mô tả trách nhiệm chính của module. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBotOrder, lookupBotAccount } from "@/lib/server/bot-client";

describe("createBotOrder", () => {
  const originalApiKey = process.env.BOT_API_KEY;
  const originalLocketApiKey = process.env.LOCKET_API_KEY;
  const originalBaseUrl = process.env.BOT_BASE_URL;

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalApiKey === undefined) delete process.env.BOT_API_KEY;
    else process.env.BOT_API_KEY = originalApiKey;
    if (originalLocketApiKey === undefined) delete process.env.LOCKET_API_KEY;
    else process.env.LOCKET_API_KEY = originalLocketApiKey;
    if (originalBaseUrl === undefined) delete process.env.BOT_BASE_URL;
    else process.env.BOT_BASE_URL = originalBaseUrl;
  });

  it("looks up the existing bot order returned by a 409 and preserves idempotency", async () => {
    process.env.BOT_API_KEY = "server-test-key";
    process.env.BOT_BASE_URL = "https://caidat.xyz/api/v1";
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ order: { code: "BOT-ORDER-7" } }), {
          status: 409,
          headers: { "content-type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ order: { code: "BOT-ORDER-7", status: "completed" } }),
          { status: 200, headers: { "content-type": "application/json" } }
        )
      );
    vi.stubGlobal("fetch", fetchMock);

    const order = await createBotOrder({
      username: "locket-user",
      planId: "year",
      idempotencyKey: "WEB-PAYMENT-7",
    });

    expect(order.code).toBe("BOT-ORDER-7");
    expect(order.status).toBe("completed");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({
      "idempotency-key": "WEB-PAYMENT-7",
    });
    expect(String(fetchMock.mock.calls[1][0])).toContain("/orders/BOT-ORDER-7");
  });

  it("uses the legacy server-side key when BOT_API_KEY is unset", async () => {
    delete process.env.BOT_API_KEY;
    process.env.LOCKET_API_KEY = "legacy-server-test-key";
    process.env.BOT_BASE_URL = "https://caidat.xyz/api/v1";
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ username: "locket-user" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    await lookupBotAccount("locket-user");

    expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({
      authorization: "Bearer legacy-server-test-key",
    });
  });
});
