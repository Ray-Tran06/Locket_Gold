/** Ghi chú tệp: mã nguồn cho src/components/accounts/tab-preferences.tsx; mô tả trách nhiệm chính của module. */
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Eye, RotateCcw, Save } from "lucide-react";
import { accountApi, ApiHttpError } from "@/lib/api";
import { preferencesSchema } from "@/lib/schemas";
import { UserPreferences } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";/** Ghi chú: component React TabPreferences đảm nhận phần giao diện tương ứng. */


export function TabPreferences({ username }: { username: string }) {
  const queryClient = useQueryClient();
  const [previewBase64, setPreviewBase64] = useState<string | null>(null);

  const prefQuery = useQuery({
    queryKey: ["account-preferences", username],
    queryFn: () => accountApi.getPreferences(username),
  });

  const form = useForm<UserPreferences>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: {
      gold_since: "",
      birthday: "",
      birthday_name: "",
      love_date: "",
      love_partner: "",
      custom_event_date: "",
      custom_event_title: "",
      tet_countdown: false,
      widget_mode: "auto",
      widget_theme: "auto",
      reaction_preset: "default",
      count_preset: "default",
      streak_style: "hourglass_spinning",
    },
  });

  useEffect(() => {
    if (prefQuery.data) {
      form.reset({
        ...form.getValues(),
        ...prefQuery.data,
      });
    }
  }, [prefQuery.data, form]);

  useEffect(() => {    /** Ghi chú: xử lý sự kiện liên quan đến handleBeforeUnload. */
    
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (form.formState.isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [form.formState.isDirty]);

  const saveMut = useMutation({
    mutationFn: (values: UserPreferences) => accountApi.updatePreferences(username, values),
    onSuccess: (updated) => {
      form.reset(updated);
      toast.success("Đã lưu cấu hình cá nhân hóa!");
      queryClient.invalidateQueries({ queryKey: ["account-preferences", username] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  const resetGoldSinceMut = useMutation({
    mutationFn: () => accountApi.setGoldSince(username, "reset"),
    onSuccess: () => {
      form.setValue("gold_since", "");
      toast.success("Đã reset ngày Gold-Since về mặc định");
      queryClient.invalidateQueries({ queryKey: ["account-preferences", username] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  const previewMut = useMutation({
    mutationFn: () => accountApi.getPreferencesPreview(username),
    onSuccess: (res) => {
      setPreviewBase64(res.image_base64);
      toast.success("Đã render ảnh xem trước Widget iOS!");
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      <Card className="xl:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">Cá nhân hóa Locket độc quyền & Ngày Gold</CardTitle>
          <CardDescription>
            Định dạng ngày chuẩn <code className="text-amber-700">DD/MM/YYYY</code> (năm 1970–2100)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit((v) => saveMut.mutate(v))} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div className="space-y-1.5">
                <Label>Ngày tham gia Locket Gold (gold_since)</Label>
                <Input placeholder="vd: 19/05/2005" {...form.register("gold_since")} />
                {form.formState.errors.gold_since && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.gold_since.message}
                  </p>
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={resetGoldSinceMut.isPending}
                onClick={() => resetGoldSinceMut.mutate()}
                className="gap-1.5 w-fit"
              >
                <RotateCcw className="h-4 w-4" />
                Reset gold-since
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Ngày sinh nhật (birthday)</Label>
                <Input placeholder="19/05/2004" {...form.register("birthday")} />
                {form.formState.errors.birthday && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.birthday.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Tên hiển thị sinh nhật</Label>
                <Input placeholder="Bé Linh" {...form.register("birthday_name")} />
              </div>

              <div className="space-y-1.5">
                <Label>Ngày kỷ niệm yêu (love_date)</Label>
                <Input placeholder="14/02/2024" {...form.register("love_date")} />
                {form.formState.errors.love_date && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.love_date.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Tên cặp đôi (love_partner)</Label>
                <Input placeholder="Minh ♥ Linh" {...form.register("love_partner")} />
              </div>

              <div className="space-y-1.5">
                <Label>Ngày sự kiện riêng (custom_event_date)</Label>
                <Input placeholder="01/06/2027" {...form.register("custom_event_date")} />
                {form.formState.errors.custom_event_date && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.custom_event_date.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Tiêu đề sự kiện riêng</Label>
                <Input placeholder="Thi THPT" {...form.register("custom_event_title")} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Chế độ Widget (widget_mode)</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  {...form.register("widget_mode")}
                >
                  {["auto", "love", "birthday", "tet", "custom", "holiday"].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Giao diện Widget (widget_theme)</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  {...form.register("widget_theme")}
                >
                  {["auto", "rose", "dark", "neon", "royal", "ocean"].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Bộ đếm (count_preset)</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  {...form.register("count_preset")}
                >
                  {["default", "fast", "royal", "love", "cute"].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Kiểu chuỗi Streak (streak_style)</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  {...form.register("streak_style")}
                >
                  <option value="hourglass_spinning">hourglass_spinning</option>
                  <option value="hourglass">hourglass</option>
                  <option value="flame">flame</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Reaction Preset (default|love|genz|cute|vip|tet hoặc 4–6 emoji riêng)</Label>
              <Input placeholder="vd: default hoặc 🫶 🥹 🔥 💀" {...form.register("reaction_preset")} />
              {form.formState.errors.reaction_preset && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.reaction_preset.message}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
              <Label htmlFor="tet-countdown">Đếm ngược Tết Nguyên Đán (tet_countdown)</Label>
              <Switch
                id="tet-countdown"
                checked={Boolean(form.watch("tet_countdown"))}
                onCheckedChange={(v) => form.setValue("tet_countdown", v, { shouldDirty: true })}
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <Button
                type="submit"
                disabled={saveMut.isPending}
                className="bg-gradient-to-r from-amber-500 to-yellow-500 text-black font-semibold gap-1.5"
              >
                <Save className="h-4 w-4" />
                {saveMut.isPending ? "Đang lưu..." : "Lưu cấu hình"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={previewMut.isPending}
                onClick={() => previewMut.mutate()}
                className="gap-1.5"
              >
                <Eye className="h-4 w-4 text-amber-700" />
                {previewMut.isPending ? "Đang render..." : "Xem trước trực tiếp"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="flex flex-col">
        <CardHeader>
          <CardTitle className="text-base">Xem trước Khung & Widget iOS</CardTitle>
          <CardDescription>Render trực tiếp từ máy chủ Locket Gold</CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex items-center justify-center bg-zinc-950 rounded-b-xl p-4 min-h-[320px]">
          {previewBase64 ? (
            <img
              src={
                previewBase64.startsWith("data:")
                  ? previewBase64
                  : `data:image/jpeg;base64,${previewBase64}`
              }
              alt="Widget Preview"
              className="max-h-96 rounded-xl object-contain shadow-2xl"
            />
          ) : (
            <p className="text-xs text-muted-foreground text-center">
              Nhấn nút <strong>Xem trước trực tiếp</strong> sau khi lưu cấu hình để xem ảnh ghép.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
