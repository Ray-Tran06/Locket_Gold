/** Ghi chú tệp: mã nguồn cho src/app/settings/page.tsx; mô tả trách nhiệm chính của module. */
"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { KeyRound, Moon, Sun, Trash2, CheckCircle2 } from "lucide-react";
import { SERVER_API_KEY_CONFIGURED, useAuthStore } from "@/store/use-auth-store";
import { walletApi, ApiHttpError } from "@/lib/api";
import { formatVND } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";/** Ghi chú: component React SettingsPage đảm nhận phần giao diện tương ứng. */


export default function SettingsPage() {
  const queryClient = useQueryClient();
  const { apiKey, setApiKey, clearApiKey, theme, setTheme } = useAuthStore();
  const [inputKey, setInputKey] = useState(apiKey);

  const testAndSaveMut = useMutation({
    mutationFn: async (key?: string) => {
      if (key) setApiKey(key);
      return walletApi.getMe();
    },
    onSuccess: (profile) => {
      toast.success(`Kết nối thành công! Số dư hiện tại: ${formatVND(profile.balance)}`);
      queryClient.invalidateQueries();
    },
    onError: (err: ApiHttpError) => {
      toast.error(`Xác thực thất bại: ${err.message}`);
    },
  });  /** Ghi chú: xử lý sự kiện liên quan đến handleClearCache. */
  

  const handleClearCache = () => {
    queryClient.clear();
    toast.success("Đã xóa toàn bộ bộ nhớ đệm React Query");
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="rounded-3xl border border-amber-200 bg-gradient-to-r from-[#fffaf0] to-[#fff1cf] p-5 shadow-sm shadow-amber-900/[0.04] md:p-6">
        <h2 className="text-2xl font-bold">Cài đặt hệ thống</h2>
        <p className="text-sm text-muted-foreground">
          Cấu hình Bearer API Key, giao diện và quản lý bộ nhớ đệm cục bộ
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-amber-700" />
            Bearer API Key (caidat.xyz)
          </CardTitle>
          <CardDescription>
            {SERVER_API_KEY_CONFIGURED
              ? "API Key được cấu hình riêng ở server; trình duyệt không lưu hoặc hiển thị token."
              : "Key được lưu trên trình duyệt và tự gắn vào các request."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {SERVER_API_KEY_CONFIGURED ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <div>
                <p className="font-semibold text-emerald-900">API Key đã được cấu hình</p>
                <p className="mt-1 text-xs text-emerald-800">
                  Các yêu cầu API được gửi qua máy chủ bảo mật.
                </p>
              </div>
              <Button
                disabled={testAndSaveMut.isPending}
                onClick={() => testAndSaveMut.mutate(undefined)}
                className="gap-1.5 bg-emerald-700 text-white hover:bg-emerald-800"
              >
                <CheckCircle2 className="h-4 w-4" />
                {testAndSaveMut.isPending ? "Đang kiểm tra..." : "Kiểm tra kết nối"}
              </Button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label>API Key của bạn</Label>
              <Input
                type="password"
                placeholder="Nhập Bearer token..."
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {!SERVER_API_KEY_CONFIGURED && (
              <Button
                disabled={!inputKey.trim() || testAndSaveMut.isPending}
                onClick={() => testAndSaveMut.mutate(inputKey.trim())}
                className="gap-1.5 bg-gradient-to-r from-amber-500 to-yellow-500 font-semibold text-black"
              >
                <CheckCircle2 className="h-4 w-4" />
                {testAndSaveMut.isPending ? "Đang kiểm tra..." : "Lưu & Kiểm tra kết nối"}
              </Button>
            )}
            {!SERVER_API_KEY_CONFIGURED && apiKey && (
              <Button
                variant="destructive"
                onClick={() => {
                  clearApiKey();
                  setInputKey("");
                  queryClient.clear();
                  toast.info("Đã xóa API Key");
                }}
              >
                Xóa Key
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Giao diện & Bộ nhớ đệm</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Chế độ màu (Theme)</p>
              <p className="text-xs text-muted-foreground">Giao diện sáng ấm, điểm nhấn Gold/Amber</p>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={theme === "dark" ? "default" : "outline"}
                onClick={() => setTheme("dark")}
                className="gap-1.5"
              >
                <Moon className="h-4 w-4" />
                Tối
              </Button>
              <Button
                size="sm"
                variant={theme === "light" ? "default" : "outline"}
                onClick={() => setTheme("light")}
                className="gap-1.5"
              >
                <Sun className="h-4 w-4" />
                Sáng
              </Button>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Xóa dữ liệu cache</p>
              <p className="text-xs text-muted-foreground">
                Làm mới toàn bộ dữ liệu số dư, gói cước và danh sách tài khoản
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleClearCache} className="gap-1.5">
              <Trash2 className="h-4 w-4" />
              Xóa Cache
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
