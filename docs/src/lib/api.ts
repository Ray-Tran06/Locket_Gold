/** Ghi chú tệp: mã nguồn cho src/lib/api.ts; mô tả trách nhiệm chính của module. */
import axios, { AxiosError, AxiosResponse } from "axios";
import { v4 as uuidv4 } from "uuid";
import { SERVER_API_KEY_CONFIGURED, useAuthStore } from "@/store/use-auth-store";
import {
  AccountDetail,
  AccountsListResponse,
  AiKeyInfo,
  AiKeyRequest,
  AiKeyTestResult,
  CreateOrderRequest,
  DnsInfo,
  FunQuiz,
  FunQuizAnswerResponse,
  FunStats,
  LookupResult,
  NoteItem,
  NoteRequest,
  Order,
  PhotoboothFrame,
  PinnedNote,
  PinnedNoteRequest,
  Plan,
  TopupInfo,
  TopupRequest,
  TrialRequest,
  UserPreferences,
  UserProfile,
  WalletTransaction,
} from "./types";

const BASE_URL = "/api/proxy";/** Ghi chú: lớp ApiHttpError đóng gói logic và trạng thái liên quan. */


export class ApiHttpError extends Error {
  status: number;
  code?: string;
  raw?: unknown;

  constructor(status: number, message: string, raw?: unknown) {
    super(message);
    this.status = status;
    this.raw = raw;
  }
}/** Ghi chú: hàm mapHttpStatusMessage thực thi một nhiệm vụ logic riêng biệt trong module. */


export function mapHttpStatusMessage(status: number, serverMsg?: string): string {
  const detail = serverMsg ? ` (${serverMsg})` : "";
  const normalized = serverMsg?.toLowerCase().trim() || "";

  if (normalized.includes("invalid_topup_code")) {
    return "Mã nạp không tồn tại hoặc không còn hợp lệ";
  }
  if (normalized.includes("topup") && normalized.includes("not_found")) {
    return "Không tìm thấy mã nạp tiền";
  }
  if (normalized.includes("invalid_amount") || normalized.includes("amount")) {
    return "Số tiền nạp không hợp lệ";
  }

  switch (status) {
    case 200:
      return `Thành công${detail}`;
    case 202:
      return `Đang kích hoạt đơn hàng, vui lòng chờ giây lát${detail}`;
    case 401:
      return `API Key không hợp lệ hoặc đã hết hạn${detail}`;
    case 402:
      return `Thiếu số dư trong ví — Vui lòng nạp thêm tiền${detail}`;
    case 400:
    case 403:
    case 404:
      return `Sai dữ liệu / Không tìm thấy / Tài khoản thuộc chủ sở hữu khác${detail}`;
    case 409:
      return `Trùng đơn hàng hoặc đã vượt giới hạn cho phép${detail}`;
    case 429:
      return `Thao tác quá nhanh, vui lòng thử lại sau${detail}`;
    default:
      return serverMsg || `Lỗi máy chủ (HTTP ${status})`;
  }
}

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 25000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const apiKey = useAuthStore.getState().apiKey;
  if (apiKey && !SERVER_API_KEY_CONFIGURED) {
    config.headers.Authorization = `Bearer ${apiKey}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError<{ message?: string; error?: string; detail?: string }>) => {
    const status = error.response?.status || 0;
    const serverMsg =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.response?.data?.detail;
    const mappedMessage = status
      ? mapHttpStatusMessage(status, serverMsg)
      : "Không thể kết nối tới máy chủ caidat.xyz";

    return Promise.reject(new ApiHttpError(status, mappedMessage, error.response?.data));
  }
);/** Ghi chú: hàm unwrap thực thi một nhiệm vụ logic riêng biệt trong module. */


function unwrap<T>(res: AxiosResponse): T {
  const body = res.data;
  if (body && typeof body === "object" && "data" in body && body.data !== undefined) {
    return body.data as T;
  }
  return body as T;
}

export const walletApi = {
  getMe: async (): Promise<UserProfile> => unwrap(await apiClient.get("/me")),

  getPlans: async (): Promise<Plan[]> => {
    type PlanPayload = Omit<Plan, "price"> & { price?: number; amount?: number };
    const data = unwrap<PlanPayload[] | { items?: PlanPayload[]; plans?: PlanPayload[] }>(
      await apiClient.get("/plans")
    );
    const plans = Array.isArray(data) ? data : data.plans ?? data.items ?? [];
    return plans.map(({ amount, price, ...plan }) => {
      const resolvedPrice = price ?? amount;
      if (typeof resolvedPrice !== "number") {
        throw new Error(`Plan ${plan.id} has no numeric price`);
      }
      return { ...plan, price: resolvedPrice };
    });
  },

  getHistory: async (params?: { limit?: number; page?: number }): Promise<{
    items: WalletTransaction[];
    total?: number;
  }> => {
    const data = unwrap<WalletTransaction[] | { items: WalletTransaction[]; total?: number }>(
      await apiClient.get("/wallet/history", { params: { limit: 20, ...params } })
    );
    return Array.isArray(data) ? { items: data, total: data.length } : data;
  },

  createTopup: async (payload: TopupRequest): Promise<TopupInfo> =>
    unwrap(await apiClient.post("/wallet/topups", payload)),

  getTopup: async (code: string): Promise<TopupInfo> =>
    unwrap(await apiClient.get(`/wallet/topups/${encodeURIComponent(code)}`)),

  cancelTopup: async (code: string): Promise<void> => {
    await apiClient.delete(`/wallet/topups/${encodeURIComponent(code)}`);
  },
};

export const orderApi = {
  lookup: async (input: string): Promise<LookupResult> =>
    unwrap(await apiClient.get("/lookup", { params: { input } })),

  createOrder: async (
    payload: CreateOrderRequest,
    idempotencyKey?: string
  ): Promise<{ order: Order; status: number; message: string }> => {
    const res = await apiClient.post("/orders", payload, {
      headers: {
        "Idempotency-Key": idempotencyKey || `ord-${uuidv4()}`,
      },
    });
    return {
      order: unwrap<Order>(res),
      status: res.status,
      message: mapHttpStatusMessage(res.status),
    };
  },

  getOrders: async (params?: { status?: string; page?: number; limit?: number }): Promise<Order[]> => {
    const data = unwrap<Order[] | { items: Order[] }>(await apiClient.get("/orders", { params }));
    return Array.isArray(data) ? data : data.items || [];
  },

  getOrderDetail: async (code: string): Promise<Order> =>
    unwrap(await apiClient.get(`/orders/${encodeURIComponent(code)}`)),

  createTrial: async (payload: TrialRequest): Promise<{
    message?: string;
    dnsUrl?: string;
    status: number;
  }> => {
    const res = await apiClient.post("/trials", payload);
    const data = unwrap<{ message?: string; dns_url?: string; dnsUrl?: string }>(res);
    return {
      message: data?.message || "Đã kích hoạt dùng thử 24h thành công!",
      dnsUrl: data?.dns_url || data?.dnsUrl,
      status: res.status,
    };
  },
};

export const accountApi = {
  getAccounts: async (params: {
    q?: string;
    active_only?: 0 | 1;
    page?: number;
    limit?: number;
  }): Promise<AccountsListResponse> => {
    const data = unwrap<AccountsListResponse | AccountDetail[]>(
      await apiClient.get("/accounts", { params })
    );
    if (Array.isArray(data)) {
      return { items: data, total: data.length, page: params.page || 1, limit: params.limit || 20 };
    }
    return data;
  },

  getAccountDetail: async (username: string): Promise<AccountDetail> =>
    unwrap(await apiClient.get(`/accounts/${encodeURIComponent(username)}`)),

  getDns: async (username: string, includeMobileconfig = true): Promise<DnsInfo> =>
    unwrap(
      await apiClient.get(`/accounts/${encodeURIComponent(username)}/dns`, {
        params: { include_mobileconfig: includeMobileconfig ? 1 : 0 },
      })
    ),

  downloadMobileconfig: async (username: string): Promise<void> => {
    const res = await apiClient.get(`/accounts/${encodeURIComponent(username)}/dns`, {
      params: { download: 1 },
      responseType: "blob",
    });
    const blob = new Blob([res.data], { type: "application/x-apple-aspen-config" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `LocketGold_${username}.mobileconfig`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },

  rotateDns: async (username: string): Promise<DnsInfo> =>
    unwrap(await apiClient.post(`/accounts/${encodeURIComponent(username)}/dns/rotate`)),

  setPinnedNote: async (username: string, payload: PinnedNoteRequest): Promise<PinnedNote> =>
    unwrap(await apiClient.post(`/accounts/${encodeURIComponent(username)}/pinned-note`, payload)),

  togglePinnedNoteSnow: async (
    username: string,
    payload: { snow?: boolean; toggle?: boolean }
  ): Promise<PinnedNote> =>
    unwrap(
      await apiClient.post(`/accounts/${encodeURIComponent(username)}/pinned-note/effect`, payload)
    ),

  deletePinnedNote: async (username: string): Promise<void> => {
    await apiClient.delete(`/accounts/${encodeURIComponent(username)}/pinned-note`);
  },

  getNotes: async (username: string): Promise<NoteItem[]> => {
    const data = unwrap<NoteItem[] | { items: NoteItem[] }>(
      await apiClient.get(`/accounts/${encodeURIComponent(username)}/notes`)
    );
    return Array.isArray(data) ? data : data.items || [];
  },

  createNote: async (username: string, payload: NoteRequest): Promise<NoteItem> =>
    unwrap(await apiClient.post(`/accounts/${encodeURIComponent(username)}/notes`, payload)),

  updateNote: async (
    username: string,
    noteId: string,
    payload: Partial<NoteRequest>
  ): Promise<NoteItem> =>
    unwrap(
      await apiClient.put(
        `/accounts/${encodeURIComponent(username)}/notes/${encodeURIComponent(noteId)}`,
        payload
      )
    ),

  toggleAllNotesSnow: async (username: string, snow: boolean): Promise<void> => {
    await apiClient.post(`/accounts/${encodeURIComponent(username)}/notes/effect`, { snow });
  },

  deleteNote: async (username: string, noteId?: string): Promise<void> => {
    const path = noteId
      ? `/accounts/${encodeURIComponent(username)}/notes/${encodeURIComponent(noteId)}`
      : `/accounts/${encodeURIComponent(username)}/notes`;
    await apiClient.delete(path);
  },

  getFrames: async (username: string): Promise<PhotoboothFrame[]> => {
    const data = unwrap<PhotoboothFrame[] | { items: PhotoboothFrame[] }>(
      await apiClient.get(`/accounts/${encodeURIComponent(username)}/frames`)
    );
    return Array.isArray(data) ? data : data.items || [];
  },

  uploadFrameMultipart: async (
    username: string,
    formData: FormData
  ): Promise<PhotoboothFrame> =>
    unwrap(
      await apiClient.post(`/accounts/${encodeURIComponent(username)}/frames`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
    ),

  renameFrame: async (
    username: string,
    frameId: string,
    name: string
  ): Promise<PhotoboothFrame> =>
    unwrap(
      await apiClient.put(
        `/accounts/${encodeURIComponent(username)}/frames/${encodeURIComponent(frameId)}`,
        { name }
      )
    ),

  updateFramePreview: async (
    username: string,
    frameId: string,
    file: File
  ): Promise<PhotoboothFrame> => {
    const fd = new FormData();
    fd.append("preview_file", file);
    return unwrap(
      await apiClient.post(
        `/accounts/${encodeURIComponent(username)}/frames/${encodeURIComponent(frameId)}/preview`,
        fd,
        { headers: { "Content-Type": "multipart/form-data" } }
      )
    );
  },

  deleteFrame: async (username: string, frameId: string): Promise<void> => {
    await apiClient.delete(
      `/accounts/${encodeURIComponent(username)}/frames/${encodeURIComponent(frameId)}`
    );
  },

  getAiKey: async (username: string): Promise<AiKeyInfo> =>
    unwrap(await apiClient.get(`/accounts/${encodeURIComponent(username)}/ai-key`)),

  setAiKey: async (username: string, payload: AiKeyRequest): Promise<AiKeyInfo> =>
    unwrap(await apiClient.post(`/accounts/${encodeURIComponent(username)}/ai-key`, payload)),

  testAiKey: async (username: string): Promise<AiKeyTestResult> =>
    unwrap(await apiClient.post(`/accounts/${encodeURIComponent(username)}/ai-key/test`)),

  deleteAiKey: async (username: string): Promise<void> => {
    await apiClient.delete(`/accounts/${encodeURIComponent(username)}/ai-key`);
  },

  getPreferences: async (username: string): Promise<UserPreferences> =>
    unwrap(await apiClient.get(`/accounts/${encodeURIComponent(username)}/preferences`)),

  updatePreferences: async (
    username: string,
    payload: Partial<UserPreferences>
  ): Promise<UserPreferences> =>
    unwrap(await apiClient.put(`/accounts/${encodeURIComponent(username)}/preferences`, payload)),

  setGoldSince: async (username: string, value: string): Promise<UserPreferences> => {
    const body = value === "reset" ? "reset" : { date: value };
    return unwrap(await apiClient.post(`/accounts/${encodeURIComponent(username)}/gold-since`, body));
  },

  getPreferencesPreview: async (username: string): Promise<{ image_base64: string }> =>
    unwrap(await apiClient.get(`/accounts/${encodeURIComponent(username)}/preferences/preview`)),
};

export const funApi = {
  getStats: async (): Promise<FunStats> => unwrap(await apiClient.get("/fun")),

  checkin: async (): Promise<{ xp_earned: number; stats: FunStats; message?: string }> =>
    unwrap(await apiClient.post("/fun/checkin")),

  restoreStreak: async (): Promise<{ stats: FunStats; message?: string }> =>
    unwrap(await apiClient.post("/fun/restore-streak")),

  getQuiz: async (): Promise<FunQuiz> => unwrap(await apiClient.get("/fun/quiz")),

  answerQuiz: async (payload: {
    quiz_id?: string;
    answer: string | number;
  }): Promise<FunQuizAnswerResponse> => unwrap(await apiClient.post("/fun/quiz/answer", payload)),

  redeem: async (): Promise<{ message?: string; code?: string }> =>
    unwrap(await apiClient.post("/fun/redeem")),
};
