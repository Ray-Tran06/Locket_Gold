/** Ghi chú tệp: mã nguồn cho src/app/lookup/page.tsx; mô tả trách nhiệm chính của module. */
"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Search,
  Crown,
  Eye,
  Zap,
  Palette,
  Sparkles,
  ShieldCheck,
  Gift,
  ArrowRight,
} from "lucide-react";
import { accountApi, orderApi, ApiHttpError } from "@/lib/api";
import { LookupResult, Order } from "@/lib/types";
import { formatDateVN, formatVND, getLookupPlanStatus } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { LocketAvatar } from "@/components/locket-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";/** Ghi chú: component React LookupAndOrdersContent đảm nhận phần giao diện tương ứng. */


function LookupAndOrdersContent() {
  const [lookupInput, setLookupInput] = useState("");
  const [lookupResult, setLookupResult] = useState<LookupResult | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedOrderCode, setSelectedOrderCode] = useState<string | null>(null);

  const ordersQuery = useQuery({
    queryKey: ["orders", statusFilter],
    queryFn: () =>
      orderApi.getOrders(statusFilter === "all" ? undefined : { status: statusFilter }),
  });

  const allOrdersQuery = useQuery({
    queryKey: ["orders", "all"],
    queryFn: () => orderApi.getOrders(),
  });

  const managedAccountsQuery = useQuery({
    queryKey: ["lookup-managed-account", lookupResult?.username],
    queryFn: () => accountApi.getAccounts({ q: lookupResult!.username, page: 1, limit: 20 }),
    enabled: Boolean(lookupResult?.username),
  });

  const orderDetailQuery = useQuery({
    queryKey: ["order-detail", selectedOrderCode],
    queryFn: () => orderApi.getOrderDetail(selectedOrderCode!),
    enabled: Boolean(selectedOrderCode),
  });

  const lookupMut = useMutation({
    mutationFn: orderApi.lookup,
    onSuccess: (data) => {
      setLookupResult(data);
      toast.success(`Đã tìm thấy tài khoản @${data.username}`);
    },
    onError: (err: ApiHttpError) => {
      setLookupResult(null);
      toast.error(err.message);
    },
  });

  return (
    <div className="space-y-8">
      <section className="relative grid overflow-hidden rounded-[28px] border border-amber-200 bg-[radial-gradient(circle_at_85%_15%,rgba(255,214,105,.45),transparent_34%),linear-gradient(120deg,#fff8e4,#fff1c8)] px-5 py-8 shadow-sm shadow-amber-900/[0.04] md:px-10 md:py-12 lg:grid-cols-[1.1fr_.9fr]">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-amber-400/25" />
        <div className="pointer-events-none absolute right-4 top-4 h-40 w-40 rounded-full border border-amber-400/20" />
        <div className="relative z-10">
          <Badge className="mb-5 border-amber-300 bg-white/80 text-amber-800 shadow-sm">
            <Zap className="mr-1.5 h-3.5 w-3.5" />
            Kích hoạt tự động 24/7
          </Badge>
          <h2 className="max-w-2xl text-3xl font-black tracking-tight text-[#211d17] md:text-5xl">
            Mở khóa trọn vẹn{" "}
            <span className="bg-gradient-to-r from-amber-600 via-orange-500 to-amber-700 bg-clip-text text-transparent">
              Locket Gold
            </span>
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground md:text-base">
            Xác minh tài khoản, chọn gói phù hợp và kích hoạt nhanh chóng qua hệ thống thanh toán tự động.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button
              asChild
              className="h-11 bg-gradient-to-r from-amber-400 to-yellow-500 px-5 font-bold text-black shadow-lg shadow-amber-500/20"
            >
              <a href="#quan-ly">
                Bắt đầu kích hoạt
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
            <Button asChild variant="outline" className="h-11 border-amber-900/10 bg-white/80 px-5">
              <a href="#quan-ly">Quản lý Locket</a>
            </Button>
          </div>
        </div>
        <div className="relative hidden min-h-64 items-center justify-center lg:flex">
          <div className="absolute h-56 w-56 rounded-full bg-amber-200/50 blur-3xl" />
          <div className="relative flex items-center gap-3">
            <div className="mt-10 h-56 w-32 -rotate-6 rounded-[28px] border-[6px] border-[#312b22] bg-[#f3c7a6] p-1.5 shadow-xl">
              <div className="flex h-full flex-col justify-between rounded-[19px] bg-gradient-to-br from-[#e7b994] via-[#f2ddc2] to-[#a5b78b] p-3">
                <span className="mx-auto h-1 w-9 rounded-full bg-black/50" />
                <div className="rounded-xl bg-white/75 p-2 text-[9px] font-semibold text-[#302a24]">
                  A little moment
                  <div className="mt-2 h-20 rounded-lg bg-gradient-to-br from-[#dba782] to-[#84986a]" />
                </div>
                <span className="mx-auto h-1 w-8 rounded-full bg-black/40" />
              </div>
            </div>
            <div className="h-64 w-36 rotate-3 rounded-[30px] border-[6px] border-[#312b22] bg-[#29261f] p-1.5 shadow-2xl">
              <div className="flex h-full flex-col justify-between rounded-[21px] bg-gradient-to-b from-[#3b352b] to-[#1d1b18] p-3 text-white">
                <div className="flex items-center justify-between text-[9px] font-bold">
                  locket <Crown className="h-3.5 w-3.5 text-amber-400" />
                </div>
                <div>
                  <div className="h-24 rounded-xl bg-gradient-to-br from-[#e8bd9b] via-[#d88e6f] to-[#9bab7c]" />
                  <div className="mt-2 rounded-lg bg-amber-400 px-2 py-1.5 text-center text-[8px] font-black text-[#33240c]">
                    GOLD MEMBER
                  </div>
                  <div className="mt-2 flex gap-1">
                    {[0, 1, 2, 3].map((item) => (
                      <span key={item} className="h-5 flex-1 rounded bg-amber-100/20" />
                    ))}
                  </div>
                </div>
                <span className="mx-auto h-1 w-8 rounded-full bg-white/50" />
              </div>
            </div>
          </div>
          <div className="absolute bottom-5 left-2 rounded-2xl border border-white bg-white/95 px-4 py-3 shadow-lg">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-amber-700" />
              <span className="text-xs font-bold text-[#302a24]">Hỗ trợ quy trình</span>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { icon: Zap, title: "Kích hoạt nhanh", text: "Tự động 24/7" },
          { icon: Palette, title: "23 màu & tuyết", text: "Ghi chú cá nhân" },
          { icon: Sparkles, title: "Filter AI", text: "Khoảnh khắc sáng tạo" },
          { icon: Gift, title: "Tặng đặc quyền", text: "YouTube & Spotify" },
        ].map((feature) => (
          <Card key={feature.title} className="border-border/70 bg-card/60">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-400/10">
                <feature.icon className="h-4 w-4 text-amber-700" />
              </div>
              <div>
                <p className="text-sm font-semibold">{feature.title}</p>
                <p className="text-xs text-muted-foreground">{feature.text}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      <div id="quan-ly" className="scroll-mt-24">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">1. Tra cứu tài khoản Locket</CardTitle>
            <CardDescription>Nhập @username hoặc dán link https://locket.cam/...</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="vd: @demo_user hoặc https://locket.cam/demo_user"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && lookupInput.trim() && lookupMut.mutate(lookupInput.trim())}
              />
              <Button
                disabled={!lookupInput.trim() || lookupMut.isPending}
                onClick={() => lookupMut.mutate(lookupInput.trim())}
                className="gap-1.5"
              >
                <Search className="h-4 w-4" />
                {lookupMut.isPending ? "Đang tìm..." : "Tra cứu"}
              </Button>
            </div>

            {lookupResult && (
              (() => {
                const planStatus = getLookupPlanStatus(lookupResult);
                const matchingOrders = (allOrdersQuery.data || [])
                  .filter((order) => order.username.replace(/^@/, "").toLowerCase() === lookupResult.username.replace(/^@/, "").toLowerCase())
                  .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
                const latestOrder = matchingOrders[0];
                const managedAccount = managedAccountsQuery.data?.items.find(
                  (item) => item.username.replace(/^@/, "").toLowerCase() === lookupResult.username.replace(/^@/, "").toLowerCase()
                );
                const orderStatusLabel = latestOrder
                  ? latestOrder.status === "completed"
                    ? "Đã thanh toán và kích hoạt cho nick này"
                    : latestOrder.status === "activating"
                      ? "Đơn đang được cấp cho nick này"
                      : latestOrder.status === "pending"
                        ? "Đã tạo đơn, đang chờ thanh toán"
                        : latestOrder.status === "failed"
                          ? "Đơn thất bại, chưa hoàn tất cấp gói"
                          : latestOrder.status === "refunded"
                            ? "Đơn đã được hoàn tiền"
                            : `Đơn hàng: ${latestOrder.status}`
                  : "Chưa tìm thấy đơn mua cho nick này";
                return (
                  <>
              <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <LocketAvatar
                    username={lookupResult.username}
                    className="h-14 w-14 border border-amber-500/40"
                  />
                  <div>
                    <p className="font-bold text-base">
                      {lookupResult.display_name || lookupResult.username}
                    </p>
                    <p className="text-xs text-muted-foreground font-mono">
                      @{lookupResult.username}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Badge variant={planStatus.kind === "active" ? "default" : planStatus.kind === "expired" ? "destructive" : "secondary"}>
                        {planStatus.label}
                      </Badge>
                      <Badge variant={managedAccount ? "default" : "secondary"}>
                        {managedAccountsQuery.isPending
                          ? "Đang đối chiếu danh sách quản lý"
                          : managedAccountsQuery.isError
                            ? "Không xác định danh sách quản lý"
                            : managedAccount
                              ? "Đã có trong danh sách quản lý"
                              : "Chưa có trong danh sách quản lý"}
                      </Badge>
                    </div>
                    {planStatus.detail && <p className="mt-1 text-xs text-muted-foreground">{planStatus.detail}</p>}
                  </div>
                </div>
              </div>
              <div className="mt-3 rounded-xl border border-border/70 bg-white/80 px-4 py-3 text-sm">
                <p className="font-semibold">Trạng thái trong danh sách tài khoản admin quản lý</p>
                {managedAccountsQuery.isPending ? (
                  <p className="mt-1 text-muted-foreground">Đang đối chiếu danh sách tài khoản…</p>
                ) : managedAccountsQuery.isError ? (
                  <p className="mt-1 text-muted-foreground">Không tải được danh sách tài khoản đang quản lý.</p>
                ) : managedAccount ? (
                  <>
                    <p className="mt-1 font-medium">
                      Đã có trong danh sách · {managedAccount.is_active ? "Gói đang hoạt động" : "Gói đã hết hạn hoặc chưa hoạt động"}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {managedAccount.plan_name || "Gói chưa xác định"}
                      {managedAccount.expires_at ? ` · HSD ${formatDateVN(managedAccount.expires_at)}` : ""}
                    </p>
                  </>
                ) : (
                  <p className="mt-1 font-medium">Chưa có trong danh sách tài khoản API Key này đang quản lý.</p>
                )}
              </div>
              <div className="mt-3 rounded-xl border border-border/70 bg-white/80 px-4 py-3 text-sm">
                <p className="font-semibold">Đối chiếu đơn mua trên API Key hiện tại</p>
                {allOrdersQuery.isPending ? (
                  <p className="mt-1 text-muted-foreground">Đang kiểm tra lịch sử đơn hàng…</p>
                ) : allOrdersQuery.isError ? (
                  <p className="mt-1 text-muted-foreground">Không tải được lịch sử đơn để xác nhận giao dịch.</p>
                ) : (
                  <>
                    <p className="mt-1 font-medium">{orderStatusLabel}</p>
                    {latestOrder && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {latestOrder.plan_name || latestOrder.plan_id} · Mã đơn {latestOrder.code} · {formatDateVN(latestOrder.created_at)}
                      </p>
                    )}
                    {!latestOrder && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Chỉ đối chiếu đơn thuộc API Key đang kết nối; đơn mua ở nơi khác có thể không xuất hiện ở đây.
                      </p>
                    )}
                  </>
                )}
              </div>
                  </>
                );
              })()
            )}
          </CardContent>
        </Card>

      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">Lịch sử đơn hàng</CardTitle>
            <CardDescription>Danh sách các đơn đã tạo trên hệ thống</CardDescription>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {["all", "completed", "activating", "failed"].map((st) => (
              <Button
                key={st}
                size="sm"
                variant={statusFilter === st ? "default" : "outline"}
                onClick={() => setStatusFilter(st)}
              >
                {st === "all"
                  ? "Tất cả"
                  : st === "completed"
                  ? "Thành công"
                  : st === "activating"
                  ? "Đang kích hoạt"
                  : "Thất bại"}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="py-3 px-2">Mã đơn</th>
                  <th className="py-3 px-2">Username</th>
                  <th className="py-3 px-2">Gói</th>
                  <th className="py-3 px-2">Giá tiền</th>
                  <th className="py-3 px-2">Trạng thái</th>
                  <th className="py-3 px-2">Ngày tạo</th>
                  <th className="py-3 px-2 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {ordersQuery.data?.length ? (
                  ordersQuery.data.map((ord: Order) => (
                    <tr key={ord.code} className="border-b border-border/50 hover:bg-muted/30">
                      <td className="py-3 px-2 font-mono text-xs">{ord.code}</td>
                      <td className="py-3 px-2 font-medium">@{ord.username}</td>
                      <td className="py-3 px-2">{ord.plan_name || ord.plan_id}</td>
                      <td className="py-3 px-2 text-amber-700 font-semibold">
                        {formatVND(ord.amount)}
                      </td>
                      <td className="py-3 px-2">
                        <Badge variant="outline">{ord.status}</Badge>
                      </td>
                      <td className="py-3 px-2 text-muted-foreground">
                        {formatDateVN(ord.created_at)}
                      </td>
                      <td className="py-3 px-2 text-right">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setSelectedOrderCode(ord.code)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-muted-foreground">
                      Không có đơn hàng nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={Boolean(selectedOrderCode)} onOpenChange={() => setSelectedOrderCode(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Chi tiết đơn hàng #{selectedOrderCode}</DialogTitle>
            <DialogDescription>Thông tin đồng bộ từ GET /orders/{selectedOrderCode}</DialogDescription>
          </DialogHeader>
          {orderDetailQuery.data ? (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Username:</span>
                <span className="font-mono font-bold">@{orderDetailQuery.data.username}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Gói cước:</span>
                <span>{orderDetailQuery.data.plan_name || orderDetailQuery.data.plan_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Số tiền:</span>
                <span className="text-amber-700 font-bold">
                  {formatVND(orderDetailQuery.data.amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Trạng thái:</span>
                <Badge>{orderDetailQuery.data.status}</Badge>
              </div>
              {orderDetailQuery.data.message && (
                <div className="p-2.5 rounded bg-muted text-xs mt-2">
                  {orderDetailQuery.data.message}
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Đang tải thông tin đơn...</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}/** Ghi chú: component React LookupPage đảm nhận phần giao diện tương ứng. */


export default function LookupPage() {
  return <LookupAndOrdersContent />;
}
