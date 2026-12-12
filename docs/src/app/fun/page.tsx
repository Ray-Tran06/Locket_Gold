/** Ghi chú tệp: mã nguồn cho src/app/fun/page.tsx; mô tả trách nhiệm chính của module. */
"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Flame, Sparkles, Gift, CalendarCheck, HelpCircle } from "lucide-react";
import { funApi, ApiHttpError } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
} from "@/components/ui/alert-dialog";/** Ghi chú: component React FunPage đảm nhận phần giao diện tương ứng. */


export default function FunPage() {
  const queryClient = useQueryClient();
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  const statsQuery = useQuery({
    queryKey: ["fun-stats"],
    queryFn: funApi.getStats,
  });

  const quizQuery = useQuery({
    queryKey: ["fun-quiz"],
    queryFn: funApi.getQuiz,
  });

  const checkinMut = useMutation({
    mutationFn: funApi.checkin,
    onSuccess: (res) => {
      toast.success(res.message || `Điểm danh thành công! +${res.xp_earned} XP`);
      queryClient.invalidateQueries({ queryKey: ["fun-stats"] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  const restoreMut = useMutation({
    mutationFn: funApi.restoreStreak,
    onSuccess: (res) => {
      toast.success(res.message || "Đã khôi phục chuỗi Streak!");
      queryClient.invalidateQueries({ queryKey: ["fun-stats"] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  const answerMut = useMutation({
    mutationFn: () =>
      funApi.answerQuiz({ quiz_id: quizQuery.data?.id, answer: selectedOption ?? 0 }),
    onSuccess: (res) => {
      toast[res.correct ? "success" : "info"](
        res.message || (res.correct ? `Chính xác! +${res.xp_earned} XP` : "Chưa chính xác!")
      );
      queryClient.invalidateQueries({ queryKey: ["fun-stats"] });
      queryClient.invalidateQueries({ queryKey: ["fun-quiz"] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  const redeemMut = useMutation({
    mutationFn: funApi.redeem,
    onSuccess: (res) => {
      toast.success(res.message || "Đổi thành công Gói 1 Năm từ 10.000 XP!");
      queryClient.invalidateQueries({ queryKey: ["fun-stats"] });
    },
    onError: (err: ApiHttpError) => toast.error(err.message),
  });

  const xp = statsQuery.data?.xp ?? 0;
  const redeemCost = statsQuery.data?.redeem_cost ?? 10000;

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-amber-200 bg-gradient-to-r from-[#fffaf0] to-[#fff1cf] p-5 shadow-sm shadow-amber-900/[0.04] md:p-6">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-amber-700" />
          Góc Vui — Tích điểm XP đổi quà
        </h2>
        <p className="text-sm text-muted-foreground">
          Điểm danh và trả lời Quiz mỗi ngày để tích lũy đủ 10.000 XP đổi ngay Gói Locket Gold 1 Năm
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-amber-500/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">XP hiện tại</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-amber-700">
              {new Intl.NumberFormat("vi-VN").format(xp)} XP
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Mục tiêu đổi quà: {new Intl.NumberFormat("vi-VN").format(redeemCost)} XP
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-orange-500" />
              Chuỗi Streak
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <p className="text-3xl font-bold">{statsQuery.data?.streak ?? 0} ngày</p>
            <Button
              size="sm"
              variant="outline"
              disabled={restoreMut.isPending}
              onClick={() => restoreMut.mutate()}
            >
              Khôi phục Streak
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Hành động nhanh</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Button
              disabled={statsQuery.data?.checked_in_today || checkinMut.isPending}
              onClick={() => checkinMut.mutate()}
              className="bg-gradient-to-r from-amber-500 to-yellow-500 text-black font-semibold gap-1.5"
            >
              <CalendarCheck className="h-4 w-4" />
              {statsQuery.data?.checked_in_today ? "Đã điểm danh hôm nay" : "Điểm danh hàng ngày"}
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={xp < redeemCost} className="gap-1.5">
                  <Gift className="h-4 w-4 text-amber-700" />
                  Đổi 10.000 XP → Gói 1 Năm
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Xác nhận đổi 10.000 XP lấy Gói 1 Năm?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Hệ thống sẽ trừ 10.000 XP từ tài khoản của bạn để quy đổi thành 1 gói Locket
                    Gold thời hạn 1 năm.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Hủy</AlertDialogCancel>
                  <AlertDialogAction onClick={() => redeemMut.mutate()}>
                    Xác nhận đổi quà
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-sky-700" />
              Câu đố nhận XP hôm nay
            </CardTitle>
            {quizQuery.data?.answered && <Badge>Đã hoàn thành</Badge>}
          </div>
          <CardDescription>Trả lời đúng để nhận thưởng XP ngay lập tức</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {quizQuery.data ? (
            <>
              <p className="font-medium text-base">{quizQuery.data.question}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {quizQuery.data.options?.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedOption(idx)}
                    className={`p-3 rounded-xl border text-left text-sm transition-colors ${
                      selectedOption === idx
                        ? "border-amber-500 bg-amber-100 text-amber-900 font-medium"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <span className="font-mono mr-2 text-muted-foreground">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    {opt}
                  </button>
                ))}
              </div>
              <Button
                disabled={selectedOption === null || answerMut.isPending}
                onClick={() => answerMut.mutate()}
                className="bg-amber-500 text-black font-semibold"
              >
                {answerMut.isPending ? "Đang kiểm tra..." : "Gửi câu trả lời"}
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Không có câu hỏi khả dụng lúc này.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
