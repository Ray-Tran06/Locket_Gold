"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { FileText, Image as ImageIcon, LoaderCircle, Search, ShieldCheck } from "lucide-react";
import { orderApi, ApiHttpError } from "@/lib/api";
import { LookupResult } from "@/lib/types";
import { getLookupPlanStatus } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { LocketAvatar } from "@/components/locket-avatar";
import { TabNotes } from "@/components/accounts/tab-notes";
import { TabFrames } from "@/components/accounts/tab-frames";

type ManageTab = "notes" | "frames";

export function PurchasedFeaturesManager() {
  const [lookupInput, setLookupInput] = useState("");
  const [account, setAccount] = useState<LookupResult | null>(null);
  const [activeTab, setActiveTab] = useState<ManageTab>("notes");
  const [error, setError] = useState("");

  const lookupMutation = useMutation({
    mutationFn: orderApi.lookup,
    onSuccess: (result) => {
      setAccount(result);
      setError("");
    },
    onError: (cause: ApiHttpError) => {
      setAccount(null);
      setError(cause.message || "Không tìm thấy tài khoản Locket.");
    },
  });

  const lookup = () => {
    const value = lookupInput.trim();
    if (!value) return;
    setAccount(null);
    setError("");
    lookupMutation.mutate(value);
  };

  return (
    <Card className="mt-8 overflow-hidden border-amber-200 shadow-sm">
      <CardHeader className="bg-gradient-to-r from-amber-50 to-yellow-50">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-400 text-amber-950">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <CardTitle className="text-xl">Quản lý tính năng đã mua</CardTitle>
            <CardDescription className="mt-1 max-w-2xl leading-5">
              Nhập username hoặc link Locket của tài khoản đã mua để quản lý ghi chú riêng và khung Photobooth.
              Quyền quản lý được xác nhận theo tài khoản sở hữu.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 p-5 md:p-6">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={lookupInput}
            onChange={(event) => setLookupInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") lookup();
            }}
            placeholder="Dán link Locket hoặc nhập @username"
            aria-label="Link hoặc username Locket"
          />
          <Button
            onClick={lookup}
            disabled={!lookupInput.trim() || lookupMutation.isPending}
            className="gap-2 sm:min-w-32"
          >
            {lookupMutation.isPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Tra cứu
          </Button>
        </div>

        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        {account && (
          <div className="space-y-5">
            {(() => {
              const planStatus = getLookupPlanStatus(account);
              return (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3">
              <div className="flex items-center gap-3">
                <LocketAvatar username={account.username} className="h-12 w-12 border border-amber-300" />
                <div>
                  <p className="font-bold">{account.display_name || account.username}</p>
                  <p className="font-mono text-xs text-muted-foreground">@{account.username}</p>
                </div>
              </div>
              <div className="flex flex-col items-start gap-1 sm:items-end">
                <Badge variant={planStatus.kind === "active" ? "default" : planStatus.kind === "expired" ? "destructive" : "secondary"}>
                  {planStatus.label}
                </Badge>
                {planStatus.detail && <span className="text-xs text-muted-foreground">{planStatus.detail}</span>}
                <span className="text-xs font-semibold text-muted-foreground">
                  {account.managed_by_me ? "Đã xác nhận quyền quản lý" : "Chưa xác nhận quyền quản lý"}
                </span>
              </div>
            </div>
              );
            })()}

            {account.managed_by_me ? (
              <>
                <div className="flex flex-wrap gap-2" role="tablist" aria-label="Tính năng tài khoản">
                  <Button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "notes"}
                    variant={activeTab === "notes" ? "default" : "outline"}
                    onClick={() => setActiveTab("notes")}
                    className="gap-2"
                  >
                    <FileText className="h-4 w-4" /> Ghi chú riêng
                  </Button>
                  <Button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "frames"}
                    variant={activeTab === "frames" ? "default" : "outline"}
                    onClick={() => setActiveTab("frames")}
                    className="gap-2"
                  >
                    <ImageIcon className="h-4 w-4" /> Khung Photobooth
                  </Button>
                </div>
                <div role="tabpanel">
                  {activeTab === "notes" ? <TabNotes username={account.username} /> : <TabFrames username={account.username} />}
                </div>
              </>
            ) : (
              <div className="rounded-xl border border-dashed border-amber-300 p-5 text-center">
                <p className="font-semibold">Tài khoản này chưa được xác nhận là tài khoản bạn đã mua.</p>
                <Button asChild variant="outline" className="mt-3">
                  <Link href="/lookup">Kiểm tra tài khoản và đơn hàng</Link>
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
