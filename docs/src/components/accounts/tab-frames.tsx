/** Ghi chú tệp: mã nguồn cho src/components/accounts/tab-frames.tsx; mô tả trách nhiệm chính của module. */
"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImagePlus, Trash2, Edit3 } from "lucide-react";
import { accountApi, ApiHttpError } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";/** Ghi chú: component React TabFrames đảm nhận phần giao diện tương ứng. */


export function TabFrames({ username }: { username: string }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [shots, setShots] = useState<1 | 2 | 3 | 4>(4);
  const [file, setFile] = useState<File | null>(null);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);

  const framesQuery = useQuery({
    queryKey: ["account-frames", username],
    queryFn: () => accountApi.getFrames(username),
  });

  const uploadMut = useMutation({
    mutationFn: () => {
      if (!file) throw new Error("Vui lòng chọn file ảnh khung");
      const fd = new FormData();
      fd.append("name", name || `Khung ${shots} ảnh`);
      fd.append("shots", String(shots));
      fd.append("file", file);
      if (previewFile) fd.append("preview_file", previewFile);
      return accountApi.uploadFrameMultipart(username, fd);
    },
    onSuccess: () => {
      toast.success("Đã tải lên khung Photobooth!");
      setName("");
      setFile(null);
      setPreviewFile(null);
      setLocalPreviewUrl(null);
      queryClient.invalidateQueries({ queryKey: ["account-frames", username] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  const renameMut = useMutation({
    mutationFn: ({ id, newName }: { id: string; newName: string }) =>
      accountApi.renameFrame(username, id, newName),
    onSuccess: () => {
      toast.success("Đã đổi tên khung");
      queryClient.invalidateQueries({ queryKey: ["account-frames", username] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => accountApi.deleteFrame(username, id),
    onSuccess: () => {
      toast.success("Đã xóa khung");
      queryClient.invalidateQueries({ queryKey: ["account-frames", username] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Upload Khung Photobooth mới</CardTitle>
          <CardDescription>Hỗ trợ khung 1, 2, 3 hoặc 4 ảnh (multipart/form-data)</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Tên khung</Label>
              <Input
                placeholder="vd: Khung Vintage 4 ô"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Số lượng ảnh (1 - 4)</Label>
              <div className="flex gap-2">
                {([1, 2, 3, 4] as const).map((n) => (
                  <Button
                    key={n}
                    type="button"
                    variant={shots === n ? "default" : "outline"}
                    onClick={() => setShots(n)}
                  >
                    {n} ảnh
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>File khung PNG trong suốt (bắt buộc)</Label>
              <Input
                type="file"
                accept="image/png,image/webp"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setFile(f);
                  if (f) setLocalPreviewUrl(URL.createObjectURL(f));
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label>File ảnh xem trước (tùy chọn)</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => setPreviewFile(e.target.files?.[0] || null)}
              />
            </div>

            <Button
              disabled={!file || uploadMut.isPending}
              onClick={() => uploadMut.mutate()}
              className="bg-gradient-to-r from-amber-500 to-yellow-500 text-black font-semibold gap-1.5"
            >
              <ImagePlus className="h-4 w-4" />
              {uploadMut.isPending ? "Đang tải lên..." : "Tải khung lên"}
            </Button>
          </div>

          <div className="border border-dashed border-border rounded-xl flex items-center justify-center p-4 bg-zinc-950 min-h-[220px]">
            {localPreviewUrl ? (
              <img src={localPreviewUrl} alt="Preview" className="max-h-56 object-contain" />
            ) : (
              <p className="text-xs text-muted-foreground">Xem trước file khung được chọn</p>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {framesQuery.data?.map((frame) => (
          <Card key={frame.id} className="overflow-hidden">
            <div className="aspect-[3/4] bg-zinc-900 flex items-center justify-center p-2 relative">
              <img
                src={frame.preview_url || frame.image_url || "https://placehold.co/300x400?text=Frame"}
                alt={frame.name}
                className="max-h-full max-w-full object-contain"
              />
              <Badge className="absolute top-2 right-2">{frame.shots} ảnh</Badge>
            </div>
            <CardContent className="p-3 space-y-2">
              <p className="font-semibold text-sm truncate">{frame.name}</p>
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 text-xs"
                  onClick={() => {
                    const next = window.prompt("Nhập tên mới cho khung:", frame.name);
                    if (next && next.trim()) renameMut.mutate({ id: frame.id, newName: next.trim() });
                  }}
                >
                  <Edit3 className="h-3 w-3 mr-1" />
                  Đổi tên
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => deleteMut.mutate(frame.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
