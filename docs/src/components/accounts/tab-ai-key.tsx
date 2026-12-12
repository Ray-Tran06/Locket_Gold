/** Ghi chú tệp: mã nguồn cho src/components/accounts/tab-ai-key.tsx; mô tả trách nhiệm chính của module. */
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bot, CheckCircle2, Trash2, Activity } from "lucide-react";
import { accountApi, ApiHttpError } from "@/lib/api";
import { aiKeySchema } from "@/lib/schemas";
import { AiKeyTestResult } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";/** Ghi chú: component React TabAiKey đảm nhận phần giao diện tương ứng. */


export function TabAiKey({ username }: { username: string }) {
  const queryClient = useQueryClient();
  const [testResult, setTestResult] = useState<AiKeyTestResult | null>(null);

  const aiQuery = useQuery({
    queryKey: ["account-ai-key", username],
    queryFn: () => accountApi.getAiKey(username),
  });

  const form = useForm<{
    mode: "pair" | "raw";
    account_id?: string;
    token?: string;
    raw?: string;
  }>({
    resolver: zodResolver(aiKeySchema),
    defaultValues: { mode: "pair", account_id: "", token: "", raw: "" },
  });

  const mode = form.watch("mode");

  const saveMut = useMutation({
    mutationFn: (v: { mode: "pair" | "raw"; account_id?: string; token?: string; raw?: string }) =>
      accountApi.setAiKey(
        username,
        v.mode === "pair"
          ? { account_id: v.account_id, token: v.token }
          : { raw: v.raw }
      ),
    onSuccess: () => {
      toast.success("Đã gắn Key AI Cloudflare HD!");
      form.reset({ mode, account_id: "", token: "", raw: "" });
      queryClient.invalidateQueries({ queryKey: ["account-ai-key", username] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  const testMut = useMutation({
    mutationFn: () => accountApi.testAiKey(username),
    onSuccess: (res) => {
      setTestResult(res);
      toast[res.alive ? "success" : "error"](
        res.alive ? `Key sống! Đã dùng hôm nay: ${res.used_today}` : "Key đã chết hoặc hết hạn"
      );
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  const deleteMut = useMutation({
    mutationFn: () => accountApi.deleteAiKey(username),
    onSuccess: () => {
      setTestResult(null);
      toast.success("Đã gỡ Key AI");
      queryClient.invalidateQueries({ queryKey: ["account-ai-key", username] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Bot className="h-5 w-5 text-amber-700" />
          Key AI Cloudflare HD
        </CardTitle>
        <CardDescription>Quản lý và kiểm tra quota AI tạo ảnh HD theo username</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="p-4 rounded-xl bg-muted/40 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-muted-foreground">Trạng thái key hiện tại</p>
            {aiQuery.data?.has_key ? (
              <div className="mt-1 space-y-1">
                <p className="font-mono text-sm">
                  Account ID: <strong>{aiQuery.data.account_id_masked || "********"}</strong>
                </p>
                <p className="font-mono text-sm">
                  Token: <strong>{aiQuery.data.token_masked || "****************"}</strong>
                </p>
              </div>
            ) : (
              <p className="text-sm font-medium mt-1 text-muted-foreground">Chưa gắn Key AI</p>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={!aiQuery.data?.has_key || testMut.isPending}
              onClick={() => testMut.mutate()}
              className="gap-1.5"
            >
              <Activity className="h-4 w-4 text-emerald-700" />
              {testMut.isPending ? "Đang test..." : "Test Key"}
            </Button>
            {aiQuery.data?.has_key && (
              <Button
                variant="destructive"
                disabled={deleteMut.isPending}
                onClick={() => deleteMut.mutate()}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {testResult && (
          <div className="p-3 rounded-lg border border-border bg-card flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2
                className={`h-4 w-4 ${testResult.alive ? "text-emerald-700" : "text-rose-700"}`}
              />
              <span>Trạng thái:</span>
              <Badge variant={testResult.alive ? "default" : "destructive"}>
                {testResult.alive ? "LIVE (Hoạt động)" : "DEAD (Lỗi)"}
              </Badge>
            </div>
            <span>
              Lượt dùng hôm nay: <strong>{testResult.used_today}</strong>
              {testResult.limit_today ? ` / ${testResult.limit_today}` : ""}
            </span>
          </div>
        )}

        <form onSubmit={form.handleSubmit((v) => saveMut.mutate(v))} className="space-y-4">
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={mode === "pair" ? "default" : "outline"}
              onClick={() => form.setValue("mode", "pair")}
            >
              Nhập Account ID + Token
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "raw" ? "default" : "outline"}
              onClick={() => form.setValue("mode", "raw")}
            >
              Nhập Raw (id token)
            </Button>
          </div>

          {mode === "pair" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Cloudflare Account ID</Label>
                <Input placeholder="32 ký tự hex..." {...form.register("account_id")} />
                {form.formState.errors.account_id && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.account_id.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Cloudflare API Token</Label>
                <Input type="password" placeholder="Bearer token..." {...form.register("token")} />
                {form.formState.errors.token && (
                  <p className="text-xs text-destructive">{form.formState.errors.token.message}</p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label>Chuỗi gộp (account_id token)</Label>
              <Input placeholder="vd: 9a8b7c... cf_token..." {...form.register("raw")} />
              {form.formState.errors.raw && (
                <p className="text-xs text-destructive">{form.formState.errors.raw.message}</p>
              )}
            </div>
          )}

          <Button
            type="submit"
            disabled={saveMut.isPending}
            className="bg-gradient-to-r from-amber-500 to-yellow-500 text-black font-semibold"
          >
            Lưu Key AI
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
