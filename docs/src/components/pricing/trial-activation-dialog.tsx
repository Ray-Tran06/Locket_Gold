/** Ghi chú tệp: dialog kích hoạt gói trải nghiệm Locket Gold. */
"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Loader2, Search, ShieldCheck } from "lucide-react";
import { ApiHttpError, orderApi } from "@/lib/api";
import type { LookupResult } from "@/lib/types";
import { LocketAvatar } from "@/components/locket-avatar";
import { DnsSuccessActions } from "@/components/pricing/dns-success-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/** Ghi chú: component React TrialActivationDialog hiển thị luồng kích hoạt gói miễn phí. */
export function TrialActivationDialog() {
  const [open, setOpen] = useState(false);
  const [accountInput, setAccountInput] = useState("");
  const [account, setAccount] = useState<LookupResult | null>(null);
  const [step, setStep] = useState<"lookup" | "confirm" | "success">("lookup");
  const [trialUsername, setTrialUsername] = useState("");
  const [trialResult, setTrialResult] = useState<{ message?: string; dnsUrl?: string } | null>(null);
  const queryClient = useQueryClient();

  const lookupMutation = useMutation({
    mutationFn: (input: string) => orderApi.lookup(input),
    onSuccess: (result) => {
      setAccount(result);
      setStep("confirm");
    },
  });

  const trialMutation = useMutation({
    mutationFn: (username: string) => orderApi.createTrial({ username }),
    onSuccess: (result) => {
      setTrialResult(result);
      setTrialUsername(account?.username || "");
      setStep("success");
      toast.success(result.message);
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
    },
    onError: (error: ApiHttpError) => toast.error(error.message),
  });

  const resetTrial = () => {
    setAccountInput("");
    setAccount(null);
    setStep("lookup");
    setTrialResult(null);
    setTrialUsername("");
    lookupMutation.reset();
    trialMutation.reset();
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) resetTrial();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="h-12 w-full rounded-xl bg-amber-500 font-extrabold text-white hover:bg-amber-600">
          Dùng thử
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-2xl border-amber-200 p-4 text-[#34260e] sm:max-w-md sm:p-5">
        <DialogHeader>
          <DialogTitle className="text-xl font-black text-[#34260e]">
            {step === "success"
              ? "Gói trải nghiệm"
              : step === "confirm"
                ? "Kiểm tra Link Locket"
                : "Kiểm tra tài khoản"}
          </DialogTitle>
          <DialogDescription>
            {step === "success"
              ? "Gói đã được kích hoạt cho tài khoản của bạn."
              : step === "confirm"
                ? "Vui lòng xác nhận đúng tài khoản trước khi tạo đơn dùng thử."
                : "Nhập username hoặc link Locket để kiểm tra trước khi kích hoạt gói trải nghiệm."}
          </DialogDescription>
        </DialogHeader>

        {step === "success" && trialResult ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-center gap-2 text-amber-900">
                <ShieldCheck className="h-5 w-5" />
                <p className="font-black">Đơn hàng đã kích hoạt thành công.</p>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-amber-900/10 pt-3">
                <div>
                  <p className="text-sm text-slate-500">Tài khoản</p>
                  <p className="font-bold text-slate-900">@{trialUsername}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-500">Gói dùng thử</p>
                  <p className="text-xl font-black text-amber-700">Miễn phí</p>
                </div>
              </div>
            </div>

            <DnsSuccessActions dnsUrl={trialResult.dnsUrl} />

            <div className="grid grid-cols-2 gap-3">
              <Button asChild className="h-11 rounded-xl bg-amber-500 font-bold text-white hover:bg-amber-600">
                <Link href={`/accounts/${encodeURIComponent(trialUsername)}`}>
                  Quản lý tài khoản
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-11 rounded-xl border-amber-300"
                onClick={resetTrial}
              >
                Tạo đơn mới
              </Button>
            </div>
          </div>
        ) : step === "confirm" && account ? (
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
                <p className="font-bold text-slate-900">Gói trải nghiệm</p>
                <p className="text-sm text-slate-500">1 ngày</p>
              </div>
              <p className="text-xl font-black text-amber-700">Miễn phí</p>
            </div>

            {trialMutation.error instanceof Error && (
              <p className="text-sm text-red-600" role="alert">
                {trialMutation.error.message}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="outline"
                className="h-11 rounded-xl border-amber-200 text-slate-700"
                onClick={() => {
                  setStep("lookup");
                  setAccount(null);
                  lookupMutation.reset();
                }}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Đổi Link Locket
              </Button>
              <Button
                type="button"
                disabled={trialMutation.isPending}
                className="h-11 rounded-xl bg-amber-500 font-bold text-white hover:bg-amber-600"
                onClick={() => trialMutation.mutate(account.username)}
              >
                {trialMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {trialMutation.isPending ? "Đang tạo..." : "Tạo đơn"}
              </Button>
            </div>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              const input = accountInput.trim();
              if (input) lookupMutation.mutate(input);
            }}
          >
            <label className="block space-y-2 text-sm font-semibold text-slate-700" htmlFor="trial-account">
              Username hoặc link Locket
              <Input
                id="trial-account"
                autoComplete="off"
                required
                value={accountInput}
                onChange={(event) => setAccountInput(event.target.value)}
                placeholder="Nhập username hoặc link"
                disabled={lookupMutation.isPending}
                className="h-12 rounded-xl border-amber-200 bg-white px-4 outline-none focus-visible:border-amber-500 focus-visible:ring-2 focus-visible:ring-amber-200"
              />
            </label>
            {lookupMutation.error instanceof Error && (
              <p className="text-sm text-red-600" role="alert">
                {lookupMutation.error.message}
              </p>
            )}
            <Button
              type="submit"
              disabled={!accountInput.trim() || lookupMutation.isPending}
              className="h-11 w-full rounded-xl bg-amber-500 font-bold text-white hover:bg-amber-600"
            >
              {lookupMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Search className="mr-2 h-4 w-4" />
              )}
              {lookupMutation.isPending ? "Đang tra cứu..." : "Kiểm tra tài khoản"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
