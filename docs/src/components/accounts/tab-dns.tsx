/** Ghi chú tệp: mã nguồn cho src/components/accounts/tab-dns.tsx; mô tả trách nhiệm chính của module. */
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Download, RefreshCw, ShieldAlert } from "lucide-react";
import { accountApi, ApiHttpError } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";/** Ghi chú: component React TabDns đảm nhận phần giao diện tương ứng. */


export function TabDns({ username }: { username: string }) {
  const queryClient = useQueryClient();

  const dnsQuery = useQuery({
    queryKey: ["account-dns", username],
    queryFn: () => accountApi.getDns(username, true),
  });

  const rotateMut = useMutation({
    mutationFn: () => accountApi.rotateDns(username),
    onSuccess: (data) => {
      queryClient.setQueryData(["account-dns", username], data);
      toast.success("Đã tạo link DNS mới và vô hiệu hóa link cũ!");
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });  /** Ghi chú: hàm copyDns thực thi một nhiệm vụ logic riêng biệt trong module. */
  

  const copyDns = () => {
    if (!dnsQuery.data?.dns_url) return;
    navigator.clipboard.writeText(dnsQuery.data.dns_url);
    toast.success("Đã sao chép DNS URL");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Cấu hình DNS & Hồ sơ iOS (.mobileconfig)</CardTitle>
        <CardDescription>
          Cài đặt DNS để duy trì trạng thái Locket Gold ổn định trên iPhone/iPad
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-2">
          <Input readOnly value={dnsQuery.data?.dns_url || "Đang tải DNS URL..."} className="font-mono" />
          <Button variant="secondary" onClick={copyDns} className="gap-1.5 shrink-0">
            <Copy className="h-4 w-4" />
            Copy DNS
          </Button>
          <Button
            onClick={() => accountApi.downloadMobileconfig(username)}
            className="bg-gradient-to-r from-amber-500 to-yellow-500 text-black font-semibold gap-1.5 shrink-0"
          >
            <Download className="h-4 w-4" />
            Tải .mobileconfig
          </Button>
        </div>

        <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5 text-xs text-muted-foreground">
            <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              Nếu khách hàng làm lộ link DNS cho người khác dùng chùa, hãy bấm{" "}
              <strong>Rotate DNS</strong> để cấp link mới ngay lập tức.
            </span>
          </div>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm" className="gap-1.5 shrink-0">
                <RefreshCw className="h-4 w-4" />
                Rotate DNS
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Xác nhận đổi mới link DNS?</AlertDialogTitle>
                <AlertDialogDescription>
                  Link DNS cũ và file .mobileconfig cũ của @{username} sẽ ngừng hoạt động ngay lập
                  tức. Khách hàng cần tải lại cấu hình mới.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Hủy</AlertDialogCancel>
                <AlertDialogAction onClick={() => rotateMut.mutate()}>
                  Xác nhận Rotate
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}
