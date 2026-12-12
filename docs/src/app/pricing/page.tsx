/** Ghi chú tệp: mã nguồn cho src/app/pricing/page.tsx; mô tả trách nhiệm chính của module. */
"use client";

import { Check, Crown } from "lucide-react";
import { formatVND } from "@/lib/utils";
import { STOREFRONT_PLANS } from "@/lib/storefront-plans";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrialActivationDialog } from "@/components/pricing/trial-activation-dialog";
import { PlanCheckoutDialog } from "@/components/pricing/plan-checkout-dialog";/** Ghi chú: component React PricingPage đảm nhận phần giao diện tương ứng. */


export default function PricingPage() {
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[30px] border border-amber-200 bg-[radial-gradient(circle_at_85%_15%,rgba(255,209,94,.42),transparent_35%),linear-gradient(120deg,#fff9e9,#fff1ce)] px-5 py-10 md:px-10 md:py-14">
        <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border border-amber-300/40" />
        <div className="relative max-w-3xl">
          <Badge className="mb-5 border-amber-300 bg-white/80 text-amber-900">
            <Crown className="mr-1.5 h-3.5 w-3.5" />
            Bảng giá Locket Gold
          </Badge>
          <h1 className="text-4xl font-black tracking-tight text-[#211d17] sm:text-5xl">
            Chọn gói phù hợp
            <span className="block text-amber-700">với khoảnh khắc của bạn.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground md:text-base">
            Giá hiển thị theo bảng giá website; đơn hàng vẫn dùng gói và mức giá do API hiện tại xử lý.
          </p>
        </div>
      </section>

      <section aria-label="Các gói nâng cấp Locket Gold" className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {STOREFRONT_PLANS.map((plan) => (
            <Card key={plan.id} className={`relative flex min-h-[620px] flex-col overflow-hidden rounded-[26px] ${plan.featured ? "border-amber-500 bg-[#fff9df] shadow-lg shadow-amber-900/[0.08]" : "border-amber-200 bg-[#fffdf8]"}`}>
              <Badge className="absolute right-5 top-5 border-amber-300 bg-amber-100 text-[9px] font-black uppercase tracking-wide text-amber-900">
                {plan.featured ? "Best seller" : "iOS"}
              </Badge>
              <CardHeader className="p-7 pb-0">
                <div className="rounded-full border border-amber-300 bg-amber-100/70 px-4 py-2">
                  <span className="text-sm font-bold text-amber-900">
                    {plan.duration}
                  </span>
                </div>
                <CardTitle className="pt-2 text-lg font-black uppercase tracking-wide text-[#34260e]">
                  {plan.title}
                </CardTitle>
                <p className="pt-1 text-4xl font-black tracking-tight text-amber-700">
                  {plan.priceLabel || formatVND(plan.price)}
                </p>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col p-7 pt-5">
                <div className="border-t border-amber-900/10" />
                <ul className="mt-4 flex-1 space-y-4 text-sm text-[#68665f]">
                  {plan.features.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
                {plan.isTrial ? (
                  <div className="mt-6">
                    <TrialActivationDialog />
                  </div>
                ) : (
                  <div className="mt-6">
                    <PlanCheckoutDialog plan={plan} />
                  </div>
                )}
              </CardContent>
            </Card>
        ))}
      </section>
    </div>
  );
}
