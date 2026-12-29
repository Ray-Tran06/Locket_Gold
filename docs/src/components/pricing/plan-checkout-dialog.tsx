/** Ghi chú tệp: mã nguồn cho src/components/pricing/plan-checkout-dialog.tsx; mô tả trách nhiệm chính của module. */
"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Copy,
  Loader2,
  Search,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import type { StorefrontPlan } from "@/lib/storefront-plans";
import { LocketAvatar } from "@/components/locket-avatar";
import { DnsSuccessActions } from "@/components/pricing/dns-success-actions";
import { WEBSITE_PAYMENT_ACCOUNT } from "@/lib/payment-details";
import { formatVND } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const paymentStatusSchema = z.enum([
  "pending",
  "approved",
  "processing",
  "completed",
  "failed",
  "rejected",
  "refunded",
]);

const lookupSchema = z.object({
  username: z.string(),
  display_name: z.string().optional(),
  avatar_url: z.string().optional(),
  is_gold: z.boolean().optional(),
});

const createPaymentSchema = z.object({
  id: z.string(),
  code: z.string(),
  amount: z.number(),
  transferContent: z.string(),
  status: paymentStatusSchema,
  username: z.string(),
  planId: z.enum(["year", "vv"]),
});

const paymentStatusResponseSchema = z.object({
  id: z.string(),
  code: z.string(),
  status: paymentStatusSchema,
  dnsUrl: z.string().nullable(),
  amount: z.number(),
  planId: z.enum(["year", "vv"]),
  createdAt: z.string(),
});

type LookupResult = z.infer<typeof lookupSchema>;
type CreatedPayment = z.infer<typeof createPaymentSchema>;
type PaymentStatus = z.infer<typeof paymentStatusResponseSchema>;/** Ghi chú: lớp ApiResponseError đóng gói logic và trạng thái liên quan. */


class ApiResponseError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}/** Ghi chú: hàm requestJson thực thi một nhiệm vụ logic riêng biệt trong module. */


async function requestJson<T>(
  url: string,
  init: RequestInit,
  schema: z.ZodType<T>
): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store" });
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    console.error("API returned a non-JSON response.", {
      method: init.method ?? "GET",
      url,
      status: response.status,
    });
    throw new ApiResponseError("Máy chủ trả về dữ liệu không hợp lệ.", response.status);
  }

  if (!response.ok) {
    const errorResponse = z
      .object({ message: z.string().optional() })
      .safeParse(payload);
    const serverMessage =
      errorResponse.success && errorResponse.data.message
        ? errorResponse.data.message
        : "Yêu cầu không thành công. Vui lòng thử lại.";
    console.error("API request failed.", {
      method: init.method ?? "GET",
      url,
      status: response.status,
      message: serverMessage,
    });
    const userMessage =
      response.status === 400
        ? `Dữ liệu không hợp lệ: ${serverMessage}`
        : response.status === 402
          ? "Ví bot đang thiếu tiền; vui lòng báo admin."
          : response.status >= 500 && response.status !== 503
            ? `Lỗi server: ${serverMessage}`
            : serverMessage;
    throw new ApiResponseError(userMessage, response.status);
  }

  const result = schema.safeParse(payload);
  if (!result.success) {
    console.error("API response did not match the expected schema.", {
      method: init.method ?? "GET",
      url,
      status: response.status,
    });
    throw new ApiResponseError("Dữ liệu trả về không đúng định dạng.", response.status);
  }
  return result.data;
}/** Ghi chú: hàm statusMessage thực thi một nhiệm vụ logic riêng biệt trong module. */


function statusMessage(status: PaymentStatus["status"]): string {
  switch (status) {
    case "pending":
      return "Đang chờ admin xác nhận tiền chuyển khoản.";
    case "approved":
      return "Thanh toán đã được xác nhận. Đang đưa đơn sang hệ thống kích hoạt.";
    case "processing":
      return "Đã nhận thanh toán, đang kích hoạt gói. Vui lòng giữ cửa sổ này mở.";
    case "completed":
      return "Gói đã được kích hoạt thành công.";
    case "failed":
      return "Kích hoạt chưa thành công. Vui lòng liên hệ admin và gửi mã giao dịch.";
    case "rejected":
      return "Giao dịch chưa được xác nhận. Vui lòng liên hệ admin và gửi mã giao dịch.";
    case "refunded":
      return "Giao dịch đã được hoàn tiền. Vui lòng liên hệ admin nếu cần hỗ trợ.";
  }
}/** Ghi chú: hàm isInProgress thực thi một nhiệm vụ logic riêng biệt trong module. */


function isInProgress(status: PaymentStatus["status"]): boolean {
  return status === "pending" || status === "approved" || status === "processing";
}/** Ghi chú: component React PlanCheckoutDialog đảm nhận phần giao diện tương ứng. */


export function PlanCheckoutDialog({ plan }: { plan: StorefrontPlan }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"lookup" | "confirm" | "payment">("lookup");
  const [lookupInput, setLookupInput] = useState("");
  const [account, setAccount] = useState<LookupResult | null>(null);
  const [payment, setPayment] = useState<CreatedPayment | null>(null);
  const [transferSignalSent, setTransferSignalSent] = useState(false);

  const lookupMutation = useMutation({
    mutationFn: (username: string) =>
      requestJson(
        "/api/website-payments/lookup",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ username }),
        },
        lookupSchema
      ),
    onSuccess: (result) => {
      setAccount(result);
      setStep("confirm");
    },
  });

  const createPaymentMutation = useMutation({
    mutationFn: () => {
      if (!account || !plan.apiPlanId) {
        throw new Error("Không xác định được tài khoản hoặc gói cần mua.");
      }
      console.info("Creating website payment.", { endpoint: "/api/website-payments" });
      return requestJson(
        "/api/website-payments",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ username: account.username, planId: plan.apiPlanId }),
        },
        createPaymentSchema
      );
    },
    onSuccess: (result) => {
      console.info("Website payment created.", {
        id: result.id,
        code: result.code,
        status: result.status,
        amount: result.amount,
      });
      setPayment(result);
      setTransferSignalSent(false);
      setStep("payment");
    },
    onError: (error) => {
      const status = error instanceof ApiResponseError ? error.status : undefined;
      console.error("Website payment creation failed.", {
        status,
        message: error instanceof Error ? error.message : "Unknown error",
      });
      toast.error(error instanceof Error ? error.message : "Không thể tạo giao dịch.");
    },
  });

  const paymentQuery = useQuery({
    queryKey: ["website-payment", payment?.id],
    queryFn: () =>
      requestJson(
        `/api/website-payments/${encodeURIComponent(payment!.id)}`,
        { method: "GET" },
        paymentStatusResponseSchema
      ),
    enabled: Boolean(payment?.id),
    refetchInterval: (query) => {
      const currentStatus = query.state.data?.status;
      return currentStatus && isInProgress(currentStatus) ? 4_000 : false;
    },
    retry: 1,
  });

  const activePayment = paymentQuery.data;  /** Ghi chú: thực hiện thao tác thay đổi dữ liệu trong resetFlow. */
  

  function resetFlow() {
    setStep("lookup");
    setLookupInput("");
    setAccount(null);
    setPayment(null);
    setTransferSignalSent(false);
    lookupMutation.reset();
    createPaymentMutation.reset();
  }  /** Ghi chú: hàm copyText thực thi một nhiệm vụ logic riêng biệt trong module. */
  

  async function copyText(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`Đã sao chép ${label}.`);
    } catch {
      toast.error("Không thể sao chép. Vui lòng chọn và sao chép thủ công.");
    }
  }

  const status = activePayment?.status ?? payment?.status;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen && !payment) resetFlow();
      }}
    >
      <DialogTrigger asChild>
        <Button className="h-12 w-full rounded-xl bg-amber-500 font-extrabold text-white hover:bg-amber-600">
          Mua gói này
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-2xl border-amber-200 p-4 sm:max-w-md sm:p-5">
        <DialogHeader>
          <DialogTitle className="text-xl font-black text-[#34260e]">
            {step === "lookup"
              ? "Kiểm tra tài khoản"
              : step === "confirm"
                ? "Kiểm tra Link Locket"
                : "Thanh toán chuyển khoản"}
          </DialogTitle>
          <DialogDescription>
            {step === "lookup"
              ? "Nhập username hoặc link Locket để kiểm tra trước khi tạo giao dịch."
              : step === "confirm"
                ? "Vui lòng xác nhận đúng tài khoản trước khi tiếp tục thanh toán."
                : "Chỉ chuyển khoản theo đúng số tiền và nội dung bên dưới."}
          </DialogDescription>
        </DialogHeader>

        {step === "lookup" && (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              lookupMutation.mutate(lookupInput.trim());
            }}
          >
            <label className="block space-y-2 text-sm font-semibold text-slate-700">
              Username hoặc link Locket
              <input
                autoComplete="off"
                className="h-12 w-full rounded-xl border border-amber-200 bg-white px-4 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
                onChange={(event) => setLookupInput(event.target.value)}
                placeholder="Nhập username hoặc link"
                value={lookupInput}
              />
            </label>
            {lookupMutation.error instanceof Error && (
              <p className="text-sm text-red-600" role="alert">
                {lookupMutation.error.message}
              </p>
            )}
            <Button
              className="h-11 w-full rounded-xl bg-amber-500 font-bold text-white hover:bg-amber-600"
              disabled={!lookupInput.trim() || lookupMutation.isPending}
              type="submit"
            >
              {lookupMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Search className="mr-2 h-4 w-4" />
              )}
              Kiểm tra tài khoản
            </Button>
          </form>
        )}

        {step === "confirm" && account && (
          <div className="space-y-5">
            <div className="rounded-xl border border-amber-300 bg-amber-50/80 px-4 py-3 text-amber-950">
              <div className="flex items-center gap-2 font-bold">
                <AlertCircle className="h-5 w-5 text-amber-600" />
                Chú ý
              </div>
              <p className="mt-1 text-sm leading-5 text-amber-900">
                Vui lòng nhập đúng link Locket để hệ thống tự động kích hoạt.
              </p>
            </div>
            <div>
              <p className="mb-2 text-sm font-bold text-slate-800">
                Nhập Link hoặc Username Locket <span className="text-red-500">*</span>
              </p>
              <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
                <LocketAvatar username={account.username} className="h-12 w-12 border border-slate-200" />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-black text-emerald-700">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Tìm thấy tài khoản
                  </p>
                  <p className="truncate text-sm font-bold text-slate-900">
                    {account.display_name || account.username}
                  </p>
                  <p className="text-xs text-slate-600">@{account.username}</p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between border-b border-amber-900/10 pb-3">
              <div>
                <p className="font-bold text-slate-900">{plan.title}</p>
                <p className="text-sm text-slate-500">{plan.duration}</p>
              </div>
              <p className="text-xl font-black text-amber-700">{formatVND(plan.price)}</p>
            </div>
            {createPaymentMutation.error instanceof Error && (
              <p className="text-sm text-red-600" role="alert">
                {createPaymentMutation.error.message}
              </p>
            )}
            <div className="flex gap-3">
              <Button
                className="h-11 flex-1 rounded-xl border-amber-200 text-slate-700"
                onClick={() => {
                  setStep("lookup");
                  setAccount(null);
                  lookupMutation.reset();
                }}
                variant="outline"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Đổi Link Locket
              </Button>
              <Button
                className="h-11 flex-1 rounded-xl bg-amber-500 font-bold text-white hover:bg-amber-600"
                disabled={createPaymentMutation.isPending}
                onClick={() => createPaymentMutation.mutate()}
              >
                {createPaymentMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {createPaymentMutation.isPending ? "Đang tạo..." : "Tiếp tục thanh toán"}
              </Button>
            </div>
          </div>
        )}

        {step === "payment" && payment && (
          <div className="space-y-2.5">
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs leading-4 text-amber-950">
              <ShieldCheck className="mr-1 inline h-4 w-4 align-text-bottom text-amber-700" />
              Website chỉ kích hoạt sau khi admin xác nhận đã nhận tiền.
            </p>

            <div className="space-y-2">
              <div className="flex items-center justify-center rounded-xl border bg-white p-2">
                <img
                  alt="Mã QR Techcombank để nhập thủ công số tiền và nội dung chuyển khoản"
                  className="h-auto max-h-52 w-full max-w-[220px] rounded-lg object-contain"
                  src="/qr-transfer.jpg"
                />
              </div>
              <p className="text-center text-xs leading-4 text-slate-500">
                QR chỉ chứa thông tin tài khoản. Sau khi quét, hãy nhập số tiền và nội dung chuyển
                khoản hiển thị bên dưới.
              </p>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div>
                  <p className="text-slate-500">Ngân hàng</p>
                  <p className="font-semibold text-slate-800">
                    {WEBSITE_PAYMENT_ACCOUNT.bankName}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Số tài khoản</p>
                  <p className="font-semibold text-slate-800">
                    {WEBSITE_PAYMENT_ACCOUNT.accountNumber}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Chủ tài khoản</p>
                  <p className="font-semibold text-slate-800">
                    {WEBSITE_PAYMENT_ACCOUNT.accountName}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-amber-200 bg-[#fffdf8] p-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-600">Số tiền</span>
                <span className="text-xl font-black text-amber-700">
                  {formatVND(payment.amount)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-600">Nội dung chuyển khoản</span>
                <Button
                  className="h-8 shrink-0 rounded-lg px-2.5"
                  onClick={() => copyText(payment.transferContent, "nội dung chuyển khoản")}
                  size="sm"
                  variant="outline"
                >
                  <Copy className="mr-1.5 h-3.5 w-3.5" />
                  Sao chép
                </Button>
              </div>
              <p className="break-all rounded-lg bg-amber-100 px-3 py-2 text-center font-mono text-sm font-bold text-amber-950">
                {payment.transferContent}
              </p>
              <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                <span>Mã giao dịch</span>
                <span className="font-mono font-semibold">{payment.code}</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center gap-2">
                {status === "completed" ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : status === "failed" || status === "rejected" || status === "refunded" ? (
                  <AlertCircle className="h-5 w-5 text-red-600" />
                ) : status === "processing" || status === "approved" ? (
                  <Loader2 className="h-5 w-5 animate-spin text-amber-600" />
                ) : (
                  <Clock3 className="h-5 w-5 text-amber-600" />
                )}
                <p className="font-bold text-slate-900">
                  {status ? statusMessage(status) : "Đang tải trạng thái giao dịch."}
                </p>
              </div>
              {paymentQuery.isError && (
                <p className="mt-2 text-sm text-red-600">
                  Không thể cập nhật trạng thái. Hãy thử tải lại; mã giao dịch của bạn vẫn được
                  lưu.
                </p>
              )}
              {activePayment?.status === "completed" && activePayment.dnsUrl && (
                <div className="mt-4 space-y-2">
                  <p className="text-sm font-semibold text-slate-700">Link DNS kích hoạt</p>
                  <div className="flex gap-2">
                    <a
                      className="min-w-0 flex-1 break-all rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm font-medium text-emerald-800 underline"
                      href={activePayment.dnsUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {activePayment.dnsUrl}
                    </a>
                    <Button
                      className="shrink-0 rounded-lg"
                      onClick={() => copyText(activePayment.dnsUrl!, "link DNS")}
                      size="icon"
                      variant="outline"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
              {activePayment?.status === "completed" && (
                <div className="mt-4">
                  <DnsSuccessActions dnsUrl={activePayment.dnsUrl} />
                </div>
              )}
            </div>

            {status === "pending" && (
              <div className="space-y-2">
                <Button
                  className="w-full rounded-xl"
                  disabled={transferSignalSent}
                  onClick={() => {
                    setTransferSignalSent(true);
                    toast.info("Đã ghi nhận thao tác. Giao dịch vẫn chờ admin xác nhận.");
                  }}
                  variant="outline"
                >
                  {transferSignalSent ? "Đã ghi nhận đã chuyển khoản" : "Tôi đã chuyển khoản"}
                </Button>
                <p className="text-center text-xs text-slate-500">
                  Chờ admin xác nhận giao dịch.
                </p>
              </div>
            )}

            {(status === "failed" || status === "rejected" || status === "refunded") && (
              <Button
                className="w-full rounded-xl"
                onClick={resetFlow}
                variant="outline"
              >
                Tạo giao dịch mới
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
