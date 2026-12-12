/** Ghi chú tệp: mã nguồn cho src/components/accounts/tab-pinned-note.tsx; mô tả trách nhiệm chính của module. */
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Snowflake, Trash2, Pin } from "lucide-react";
import { accountApi, ApiHttpError } from "@/lib/api";
import { noteSchema } from "@/lib/schemas";
import { PinnedNote } from "@/lib/types";
import { getGradientCss, NOTE_GRADIENTS } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";/** Ghi chú: component React TabPinnedNote đảm nhận phần giao diện tương ứng. */


export function TabPinnedNote({
  username,
  initialNote,
}: {
  username: string;
  initialNote?: PinnedNote | null;
}) {
  const queryClient = useQueryClient();

  const form = useForm<{ text: string; theme: string; snow: boolean }>({
    resolver: zodResolver(noteSchema),
    defaultValues: {
      text: initialNote?.text || "☕ Cà phê",
      theme: initialNote?.theme || "random",
      snow: initialNote?.snow ?? true,
    },
  });

  const watchedText = form.watch("text");
  const watchedTheme = form.watch("theme");
  const watchedSnow = form.watch("snow");

  const saveMut = useMutation({
    mutationFn: (values: { text: string; theme: string; snow: boolean }) =>
      accountApi.setPinnedNote(username, values),
    onSuccess: () => {
      toast.success("Đã cập nhật Ghi chú ghim!");
      queryClient.invalidateQueries({ queryKey: ["account-detail", username] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  const toggleSnowMut = useMutation({
    mutationFn: () => accountApi.togglePinnedNoteSnow(username, { toggle: true }),
    onSuccess: (data) => {
      form.setValue("snow", data.snow);
      toast.success(`Đã ${data.snow ? "bật" : "tắt"} hiệu ứng tuyết rơi ❄️`);
      queryClient.invalidateQueries({ queryKey: ["account-detail", username] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  const deleteMut = useMutation({
    mutationFn: () => accountApi.deletePinnedNote(username),
    onSuccess: () => {
      toast.success("Đã gỡ Note ghim");
      queryClient.invalidateQueries({ queryKey: ["account-detail", username] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Pin className="h-4 w-4 text-amber-700" />
            Ghi chú ghim đầu General
          </CardTitle>
          <CardDescription>Chọn 1 trong 23 nền Gradient & hiệu ứng tuyết rơi ❄️</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit((v) => saveMut.mutate(v))} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Nội dung ghi chú</Label>
              <Input placeholder="vd: ☕ Cà phê" {...form.register("text")} />
              {form.formState.errors.text && (
                <p className="text-xs text-destructive">{form.formState.errors.text.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Chọn màu nền Gradient (23 màu)</Label>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-48 overflow-y-auto p-1">
                {NOTE_GRADIENTS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    title={g.label}
                    onClick={() => form.setValue("theme", g.id, { shouldDirty: true })}
                    className={`h-9 rounded-lg border-2 transition-transform ${
                      watchedTheme === g.id
                        ? "border-white scale-105 shadow-md"
                        : "border-transparent opacity-80 hover:opacity-100"
                    }`}
                    style={{ background: g.css }}
                  />
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Đang chọn: <strong>{watchedTheme}</strong>
              </p>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
              <div className="flex items-center gap-2">
                <Snowflake className="h-4 w-4 text-sky-700" />
                <Label htmlFor="pinned-snow">Hiệu ứng tuyết rơi ❄️</Label>
              </div>
              <Switch
                id="pinned-snow"
                checked={watchedSnow}
                onCheckedChange={(v) => form.setValue("snow", v)}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                disabled={saveMut.isPending}
                className="bg-gradient-to-r from-amber-500 to-yellow-500 text-black font-semibold"
              >
                Ghim Note
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={toggleSnowMut.isPending}
                onClick={() => toggleSnowMut.mutate()}
                className="gap-1.5"
              >
                <Snowflake className="h-4 w-4 text-sky-700" />
                Bật/tắt tuyết nhanh
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={deleteMut.isPending}
                onClick={() => deleteMut.mutate()}
                className="gap-1.5"
              >
                <Trash2 className="h-4 w-4" />
                Gỡ Note
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="flex flex-col items-center justify-center p-8 bg-zinc-950">
        <p className="text-xs text-muted-foreground mb-4">Xem trước hiển thị trên Locket</p>
        <div
          className="px-6 py-3.5 rounded-full text-white font-semibold shadow-xl flex items-center gap-2 relative overflow-hidden"
          style={{ background: getGradientCss(watchedTheme) }}
        >
          <span>{watchedText || "Ghi chú của bạn"}</span>
          {watchedSnow && <span>❄️</span>}
        </div>
      </Card>
    </div>
  );
}
