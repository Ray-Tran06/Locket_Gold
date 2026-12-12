/** Ghi chú tệp: mã nguồn cho src/components/accounts/tab-notes.tsx; mô tả trách nhiệm chính của module. */
"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Snowflake, Trash2, Pencil, Check, X } from "lucide-react";
import { accountApi, ApiHttpError } from "@/lib/api";
import { NoteItem } from "@/lib/types";
import { getGradientCss, NOTE_GRADIENTS } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";/** Ghi chú: component React TabNotes đảm nhận phần giao diện tương ứng. */


export function TabNotes({ username }: { username: string }) {
  const queryClient = useQueryClient();
  const [newText, setNewText] = useState("");
  const [newTheme, setNewTheme] = useState("random");
  const [newSnow, setNewSnow] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editTheme, setEditTheme] = useState("random");
  const [editSnow, setEditSnow] = useState(false);

  const notesQuery = useQuery({
    queryKey: ["account-notes", username],
    queryFn: () => accountApi.getNotes(username),
  });

  const notes = notesQuery.data || [];

  const createMut = useMutation({
    mutationFn: () => accountApi.createNote(username, { text: newText.trim(), theme: newTheme, snow: newSnow }),
    onSuccess: () => {
      setNewText("");
      toast.success("Đã thêm ghi chú riêng");
      queryClient.invalidateQueries({ queryKey: ["account-notes", username] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  const updateMut = useMutation({
    mutationFn: (id: string) =>
      accountApi.updateNote(username, id, { text: editText.trim(), theme: editTheme, snow: editSnow }),
    onSuccess: () => {
      setEditingId(null);
      toast.success("Đã cập nhật ghi chú");
      queryClient.invalidateQueries({ queryKey: ["account-notes", username] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  const toggleAllSnowMut = useMutation({
    mutationFn: (snow: boolean) => accountApi.toggleAllNotesSnow(username, snow),
    onSuccess: (_, snow) => {
      toast.success(`Đã ${snow ? "bật" : "tắt"} tuyết cho toàn bộ ghi chú`);
      queryClient.invalidateQueries({ queryKey: ["account-notes", username] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id?: string) => accountApi.deleteNote(username, id),
    onSuccess: () => {
      toast.success("Đã xóa ghi chú");
      queryClient.invalidateQueries({ queryKey: ["account-notes", username] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });  /** Ghi chú: hàm startEdit thực thi một nhiệm vụ logic riêng biệt trong module. */
  

  const startEdit = (n: NoteItem) => {
    setEditingId(n.id);
    setEditText(n.text);
    setEditTheme(n.theme);
    setEditSnow(n.snow);
  };

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <CardTitle className="text-base">Danh sách Ghi chú riêng ({notes.length}/20)</CardTitle>
          <CardDescription>Tối đa 20 câu xoay vòng kèm nền gradient và tuyết rơi</CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => toggleAllSnowMut.mutate(true)}>
            <Snowflake className="h-3.5 w-3.5 mr-1 text-sky-700" />
            Bật tuyết tất cả
          </Button>
          <Button size="sm" variant="outline" onClick={() => toggleAllSnowMut.mutate(false)}>
            Tắt tuyết tất cả
          </Button>
          {notes.length > 0 && (
            <Button size="sm" variant="destructive" onClick={() => deleteMut.mutate(undefined)}>
              Xóa sạch
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-2 p-4 rounded-xl bg-muted/40 border border-border">
          <Input
            placeholder="Nhập câu ghi chú mới..."
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            disabled={notes.length >= 20}
          />
          <select
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            value={newTheme}
            onChange={(e) => setNewTheme(e.target.value)}
          >
            {NOTE_GRADIENTS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2 px-2">
            <Switch checked={newSnow} onCheckedChange={setNewSnow} />
            <span className="text-xs">❄️</span>
          </div>
          <Button
            disabled={!newText.trim() || notes.length >= 20 || createMut.isPending}
            onClick={() => createMut.mutate()}
            className="bg-amber-500 text-black font-semibold gap-1 shrink-0"
          >
            <Plus className="h-4 w-4" />
            Thêm
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {notes.map((note) => (
            <div
              key={note.id}
              className="p-3.5 rounded-xl border border-border flex items-center justify-between gap-3"
            >
              {editingId === note.id ? (
                <div className="flex-1 flex flex-wrap gap-2 items-center">
                  <Input
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="h-8 text-sm"
                  />
                  <select
                    className="h-8 rounded border border-input bg-background px-2 text-xs"
                    value={editTheme}
                    onChange={(e) => setEditTheme(e.target.value)}
                  >
                    {NOTE_GRADIENTS.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                  <Switch checked={editSnow} onCheckedChange={setEditSnow} />
                  <Button size="icon" className="h-8 w-8" onClick={() => updateMut.mutate(note.id)}>
                    <Check className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    onClick={() => setEditingId(null)}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="h-7 w-7 rounded-full shrink-0 border border-white/20"
                      style={{ background: getGradientCss(note.theme) }}
                    />
                    <div className="truncate">
                      <p className="font-medium text-sm truncate">
                        {note.text} {note.snow && "❄️"}
                      </p>
                      <p className="text-[11px] text-muted-foreground">Theme: {note.theme}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button size="icon" variant="ghost" onClick={() => startEdit(note)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-destructive"
                      onClick={() => deleteMut.mutate(note.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
