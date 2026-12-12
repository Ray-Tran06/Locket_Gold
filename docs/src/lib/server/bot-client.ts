/** Ghi chú tệp: mã nguồn cho src/lib/server/bot-client.ts; mô tả trách nhiệm chính của module. */
import type { LookupResult, Order } from "@/lib/types";/** Ghi chú: lớp BotApiError đóng gói logic và trạng thái liên quan. */


export class BotApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly responseBody?: unknown
  ) {
    super(message);
    this.name = "BotApiError";
  }
}

type JsonRecord = Record<string, unknown>;/** Ghi chú: hàm isRecord thực thi một nhiệm vụ logic riêng biệt trong module. */


function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}/** Ghi chú: hàm unwrap thực thi một nhiệm vụ logic riêng biệt trong module. */


function unwrap(value: unknown): unknown {
  if (!isRecord(value)) return value;
  if ("data" in value && value.data !== undefined) return value.data;
  return value;
}/** Ghi chú: hàm botBaseUrl thực thi một nhiệm vụ logic riêng biệt trong module. */


function botBaseUrl(): URL {
  const configured = process.env.BOT_BASE_URL || "https://caidat.xyz/api/v1";
  const url = new URL(configured);
  if (
    (url.protocol !== "https:" && url.protocol !== "http:") ||
    (process.env.NODE_ENV === "production" && url.protocol !== "https:")
  ) {
    throw new BotApiError("BOT_BASE_URL must use HTTPS in production.");
  }
  return url;
}/** Ghi chú: hàm safeErrorMessage thực thi một nhiệm vụ logic riêng biệt trong module. */


function safeErrorMessage(status: number): string {
  switch (status) {
    case 400:
      return "API bot từ chối dữ liệu giao dịch (HTTP 400).";
    case 401:
    case 403:
      return "API bot không chấp nhận thông tin xác thực (HTTP 401/403).";
    case 402:
      return "Ví bot thiếu tiền.";
    case 404:
      return "Không tìm thấy tài khoản hoặc tài nguyên trên API bot (HTTP 404).";
    case 409:
      return "API bot báo giao dịch trùng hoặc xung đột (HTTP 409).";
    default:
      return status >= 500
        ? `API bot đang lỗi (HTTP ${status}).`
        : `API bot trả lỗi HTTP ${status}.`;
  }
}/** Ghi chú: hàm requestBot thực thi một nhiệm vụ logic riêng biệt trong module. */


async function requestBot(path: string, init: RequestInit = {}): Promise<unknown> {
  const apiKey = (process.env.BOT_API_KEY || process.env.LOCKET_API_KEY)?.trim();
  if (!apiKey) {
    throw new BotApiError("BOT_API_KEY chưa được cấu hình trên máy chủ.");
  }

  const baseUrl = botBaseUrl();
  const pathWithoutLeadingSlash = path.replace(/^\/+/, "");
  const url = new URL(
    `${baseUrl.toString().replace(/\/+$/, "")}/${pathWithoutLeadingSlash}`
  );
  let response: Response | undefined;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    try {
      response = await fetch(url, {
        ...init,
        headers: {
          accept: "application/json",
          authorization: `Bearer ${apiKey}`,
          ...init.headers,
        },
        cache: "no-store",
        redirect: "error",
        signal: controller.signal,
      });
      clearTimeout(timeout);
      break;
    } catch {
      clearTimeout(timeout);
      if (attempt === 1) {
        throw new BotApiError("Không thể kết nối API bot sau khi thử lại.");
      }
    }
  }

  if (!response) {
    throw new BotApiError("Không thể kết nối API bot.");
  }

  const rawBody = await response.text();
  let body: unknown = null;
  if (rawBody) {
    try {
      body = JSON.parse(rawBody) as unknown;
    } catch {
      body = null;
    }
  }

  if (!response.ok) {
    throw new BotApiError(safeErrorMessage(response.status), response.status, body);
  }
  return unwrap(body);
}/** Ghi chú: hàm lookupBotAccount thực thi một nhiệm vụ logic riêng biệt trong module. */


export async function lookupBotAccount(input: string): Promise<LookupResult> {
  const result = await requestBot(`lookup?input=${encodeURIComponent(input)}`);
  if (!isRecord(result) || typeof result.username !== "string" || !result.username.trim()) {
    throw new BotApiError("API bot không trả về username hợp lệ.");
  }

  let avatarUrl =
    typeof result.avatar_url === "string" && result.avatar_url.trim()
      ? result.avatar_url.trim()
      : undefined;

  if (!avatarUrl) {
    try {
      const profileResponse = await fetch(
        `https://locket.cam/${encodeURIComponent(result.username.trim())}`,
        {
          headers: { accept: "text/html" },
          signal: AbortSignal.timeout(5_000),
          cache: "no-store",
        }
      );
      if (profileResponse.ok) {
        const html = await profileResponse.text();
        const profilePicture = html.match(
          /https:\/\/cdn[0-9]*\.locketcamera\.com\/[^\s"'<>]*profile_pic\.webp(?:\?[^\s"'<>]+)?/i
        );
        const ogImage = html.match(/<meta[^>]+(?:property|name)="(?:og:image|twitter:image)"[^>]+content="([^"]+)"/i);
        const profileImage = profilePicture?.[0] || ogImage?.[1];
        if (profileImage) avatarUrl = profileImage.replaceAll("&amp;", "&");
      }
    } catch {
      // Hồ sơ công khai có thể tạm không truy cập được; vẫn trả kết quả tra cứu.
    }
  }

  return {
    username: result.username.trim(),
    display_name: typeof result.display_name === "string" ? result.display_name : undefined,
    avatar_url: avatarUrl,
    is_gold: typeof result.is_gold === "boolean" ? result.is_gold : undefined,
    current_plan: typeof result.current_plan === "string" ? result.current_plan : undefined,
    expires_at:
      typeof result.expires_at === "string" || result.expires_at === null
        ? result.expires_at
        : undefined,
    managed_by_me:
      typeof result.managed_by_me === "boolean" ? result.managed_by_me : undefined,
  };
}/** Ghi chú: thực hiện thao tác thay đổi dữ liệu trong createBotOrder. */


export async function createBotOrder(input: {
  username: string;
  planId: string;
  idempotencyKey: string;
}): Promise<Order> {
  let result: unknown;
  try {
    result = await requestBot("orders", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "idempotency-key": input.idempotencyKey,
      },
      body: JSON.stringify({ username: input.username, plan_id: input.planId }),
    });
  } catch (error) {
    if (!(error instanceof BotApiError) || error.status !== 409) throw error;

    const body = unwrap(error.responseBody);
    const order = isRecord(body) && isRecord(body.order) ? body.order : body;
    const existingCode =
      isRecord(order) && typeof order.code === "string"
        ? order.code
        : isRecord(body) && typeof body.order_code === "string"
          ? body.order_code
          : null;
    if (!existingCode) {
      throw new BotApiError(
        "API bot báo đơn đã tồn tại nhưng không trả mã đơn để tra cứu.",
        409
      );
    }
    return getBotOrder(existingCode);
  }

  if (!isRecord(result)) throw new BotApiError("API bot không trả về đơn hàng hợp lệ.");
  const order = isRecord(result.order) ? result.order : result;
  if (typeof order.code !== "string" || !order.code) {
    throw new BotApiError("API bot không trả mã đơn hàng.");
  }
  return {
    code: order.code,
    username: typeof order.username === "string" ? order.username : input.username,
    plan_id: typeof order.plan_id === "string" ? order.plan_id : input.planId,
    plan_name: typeof order.plan_name === "string" ? order.plan_name : undefined,
    amount: typeof order.amount === "number" ? order.amount : 0,
    status: typeof order.status === "string" ? order.status : "pending",
    message: typeof result.message === "string" ? result.message : undefined,
    created_at: typeof order.created_at === "string" ? order.created_at : new Date().toISOString(),
    updated_at: typeof order.updated_at === "string" ? order.updated_at : undefined,
  };
}/** Ghi chú: tải hoặc truy vấn dữ liệu cho getBotOrder. */


export async function getBotOrder(orderCode: string): Promise<Order> {
  const result = await requestBot(`orders/${encodeURIComponent(orderCode)}`);
  if (!isRecord(result)) throw new BotApiError("API bot không trả về trạng thái đơn hợp lệ.");
  const order = isRecord(result.order) ? result.order : result;
  if (typeof order.status !== "string") {
    throw new BotApiError("API bot không trả trạng thái đơn.");
  }
  return {
    code: typeof order.code === "string" ? order.code : orderCode,
    username: typeof order.username === "string" ? order.username : "",
    plan_id: typeof order.plan_id === "string" ? order.plan_id : "",
    amount: typeof order.amount === "number" ? order.amount : 0,
    status: order.status,
    message: typeof order.message === "string" ? order.message : undefined,
    created_at: typeof order.created_at === "string" ? order.created_at : "",
    updated_at: typeof order.updated_at === "string" ? order.updated_at : undefined,
  };
}/** Ghi chú: tải hoặc truy vấn dữ liệu cho getBotDns. */


export async function getBotDns(username: string): Promise<string> {
  const result = await requestBot(`accounts/${encodeURIComponent(username)}/dns`);
  if (!isRecord(result) || typeof result.dns_url !== "string" || !result.dns_url) {
    const account = isRecord(result) && isRecord(result.account) ? result.account : null;
    const dns = account && isRecord(account.dns) ? account.dns : null;
    if (!dns || typeof dns.dns_url !== "string" || !dns.dns_url) {
      throw new BotApiError("API bot chưa trả về link DNS cho tài khoản.");
    }
    return dns.dns_url;
  }
  return result.dns_url;
}/** Ghi chú: tải hoặc truy vấn dữ liệu cho getBotErrorMessage. */


export function getBotErrorMessage(error: unknown): string {
  if (error instanceof BotApiError) return error.message;
  return "Không thể hoàn tất yêu cầu với API bot.";
}
