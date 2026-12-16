/** Ghi chú tệp: mã nguồn cho src/app/page.tsx; mô tả trách nhiệm chính của module. */
"use client";

import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock3,
  Crown,
  Image as ImageIcon,
  Info,
  KeyRound,
  LockKeyhole,
  MessageCircle,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";
import { formatVND } from "@/lib/utils";
import { STOREFRONT_PLANS } from "@/lib/storefront-plans";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrialActivationDialog } from "@/components/pricing/trial-activation-dialog";
import { PlanCheckoutDialog } from "@/components/pricing/plan-checkout-dialog";
import { PurchasedFeaturesManager } from "@/components/accounts/purchased-features-manager";

const benefits = [
  { icon: Search, title: "Tra cứu trước", text: "Kiểm tra username và trạng thái tài khoản." },
  { icon: Wallet, title: "Giá rõ ràng", text: "Xem gói và số tiền trước khi xác nhận." },
  { icon: ShieldCheck, title: "Theo dõi đơn", text: "Xem trạng thái kích hoạt ngay trên hệ thống." },
];

const workflow = [
  { number: "01", icon: Crown, title: "Chọn gói", text: "Tham khảo thời hạn và giá gói đang được cung cấp." },
  { number: "02", icon: Search, title: "Nhập username", text: "Tra cứu tài khoản Locket cần nâng cấp." },
  { number: "03", icon: Wallet, title: "Xác nhận đơn", text: "Kiểm tra thông tin và số dư trước khi gửi yêu cầu." },
  { number: "04", icon: Zap, title: "Theo dõi kích hoạt", text: "Mã đơn và tiến trình được hiển thị trong lịch sử." },
];

const features = [
  { icon: ImageIcon, title: "Khung Photobooth", text: "Tải lên, xem trước và quản lý khung ảnh." },
  { icon: Sparkles, title: "Ghi chú & hiệu ứng", text: "Tùy chỉnh ghi chú ghim, màu sắc và tuyết." },
  { icon: KeyRound, title: "Cấu hình AI Key", text: "Quản lý và kiểm tra key cho tài khoản." },
  { icon: Smartphone, title: "DNS & thiết bị", text: "Xem thông tin DNS và tải cấu hình iOS." },
  { icon: Clock3, title: "Thông tin gói", text: "Theo dõi gói đang sử dụng và thời hạn." },
  { icon: LockKeyhole, title: "Quản lý riêng", text: "Các thiết lập được quản lý theo username." },
];

const faqs = [
  {
    question: "Cần nhập thông tin gì để tra cứu?",
    answer: "Bạn có thể nhập username Locket hoặc đường dẫn tài khoản vào trang Kích hoạt.",
  },
  {
    question: "Giá gói xem ở đâu?",
    answer: "Bảng giá theo thông tin bạn cung cấp; đặt mua sẽ mở sau khi API được đồng bộ.",
  },
  {
    question: "Làm sao biết đơn đã kích hoạt?",
    answer: "Mở trang Kích hoạt và xem trạng thái trong phần lịch sử đơn hàng.",
  },
];/** Ghi chú: component React HomePage đảm nhận phần giao diện tương ứng. */


export default function HomePage() {
  return (
    <div className="-mt-2 space-y-0">
      <section
        id="trang-chu"
        className="relative grid min-h-[500px] scroll-mt-24 items-center gap-6 overflow-hidden rounded-[30px] bg-[radial-gradient(circle_at_78%_38%,rgba(255,195,58,.34),transparent_34%),linear-gradient(125deg,#ffe6a1,#fff2cb_55%,#fff9e9)] px-5 py-10 md:px-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-4 lg:px-10 xl:px-12 max-[767px]:-mx-4 max-[767px]:min-h-0 max-[767px]:grid-cols-1 max-[767px]:rounded-none max-[767px]:bg-[linear-gradient(180deg,#fff9e9,#fff8e7)] max-[767px]:px-5 max-[767px]:pb-9 max-[767px]:pt-12"
      >
        <div className="pointer-events-none absolute -left-20 top-0 h-72 w-72 rounded-full bg-amber-200/30 blur-3xl" />
        <div className="relative z-10">
          <p className="mb-5 flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-amber-800 sm:text-sm max-[767px]:hidden">
            <Sparkles className="h-4 w-4 text-amber-600" />
            Dịch vụ nâng cấp Locket Gold
          </p>
          <Link href="/pricing" className="mx-auto mb-8 hidden rounded-full bg-white/90 px-5 py-3 text-center text-sm font-extrabold text-orange-700 shadow-sm max-[767px]:inline-flex max-[767px]:items-center max-[767px]:gap-2"><Wallet className="h-4 w-4"/> Bảng giá nâng cấp locketgold VIP</Link>
          <h1 className="hidden max-w-[650px] py-[0.04em] text-4xl font-black leading-[1.14] tracking-[-0.055em] text-[#211d17] sm:text-5xl lg:text-6xl 2xl:text-7xl md:block">
            Nâng cấp Locket Gold
            <span className="mt-1 block py-[0.04em] bg-gradient-to-r from-amber-700 via-orange-600 to-amber-800 bg-clip-text text-transparent">
              nhanh chóng, dễ dàng.
            </span>
          </h1>
          <h1 className="mx-auto hidden max-w-[650px] text-center text-[38px] font-black leading-[1.12] tracking-[-0.045em] text-[#172033] max-[767px]:block">Mua <span className="text-amber-500 drop-shadow-[0_2px_5px_rgba(234,165,0,.3)]">LOCKET GOLD</span> giá rẻ tự động</h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-[#6c675e] sm:text-lg max-[767px]:mx-auto max-[767px]:mt-6 max-[767px]:max-w-[620px] max-[767px]:text-center max-[767px]:text-[16px] max-[767px]:leading-[1.65]">
            Chọn gói Locket Gold phù hợp, xem giá từ hệ thống và theo dõi yêu cầu nâng cấp ngay trên
            cùng một trang.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 max-[767px]:hidden">
            <Link href="/pricing">
              <Button className="h-12 gap-2 rounded-xl border border-amber-700 bg-amber-500 px-6 text-sm font-extrabold text-white shadow-lg shadow-amber-700/20 hover:bg-amber-600 sm:text-base">
                Xem bảng giá <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/lookup">
              <Button variant="ghost" className="h-12 gap-2 rounded-xl px-4 font-extrabold text-amber-900 hover:bg-amber-100/70">
                Tra cứu tài khoản <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
          <Link href="/pricing" className="mt-5 hidden justify-center gap-2 text-base font-extrabold text-orange-700 max-[767px]:flex">Xem Locket Gold Pro <ArrowRight className="h-5 w-5"/></Link>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-[#6d675d] max-[767px]:hidden">
            {["Giá gói cập nhật từ hệ thống", "Tra cứu bằng username", "Theo dõi trạng thái đơn"].map((item) => (
              <span key={item} className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-700" />
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="relative left-1/2 hidden h-[310px] w-screen max-w-[480px] -translate-x-1/2 overflow-hidden max-[767px]:block">
          <img
            src="/locket-gold-app-preview.png"
            alt="Giao diện Locket Gold trên điện thoại"
            className="hidden"
          />
          <div className="absolute right-[12%] top-[8%] h-44 w-44 rounded-full bg-amber-300/80" aria-hidden="true" />
          <img src="/hero-locket-back.jpg" alt="Trang hồ sơ Locket Gold" className="hero-image-bob absolute left-[10%] top-[12%] z-10 h-[78%] w-[34%] rounded-[20px] border-4 border-[#fff9e8] object-cover shadow-[0_18px_36px_#604d1c40]" style={{ transform: "none", animationDelay: "0s" }} />
          <img src="/hero-locket-front.jpg" alt="Các biểu tượng Locket Gold" className="hero-image-bob absolute left-[32%] top-[5%] z-20 h-[86%] w-[36%] rounded-[22px] border-4 border-[#fff9e8] object-cover shadow-[0_20px_40px_#604d1c45]" style={{ transform: "none", animationDelay: "-0.8s" }} />
          <img src="/hero-locket-center.jpg" alt="Các tính năng thành viên Locket Gold" className="hero-image-bob absolute left-[56%] top-[12%] z-10 h-[78%] w-[34%] rounded-[20px] border-4 border-[#fff9e8] object-cover shadow-[0_18px_36px_#604d1c40]" style={{ transform: "none", animationDelay: "-1.6s" }} />
          <span className="absolute bottom-[10%] right-[8%] z-30 grid h-11 w-11 rotate-[8deg] place-items-center rounded-2xl border-4 border-white bg-[#fff8e4] text-amber-600 shadow-lg" aria-hidden="true"><Sparkles className="h-5 w-5" /></span>
        </div>

        <div className="relative mx-auto grid min-h-[390px] w-full max-w-[500px] place-items-center overflow-hidden py-5 max-[560px]:min-h-[300px] max-[767px]:hidden">
          <div className="absolute right-[58px] top-[42px] h-[120px] w-[120px] rounded-full bg-amber-400 max-[560px]:h-[90px] max-[560px]:w-[90px]" />
          <img
            src="/hero-locket-back.jpg"
            alt=""
            aria-hidden="true"
            className="hero-image-bob absolute z-0 w-[145px] rounded-[20px] border-4 border-[#fff9e8] object-cover shadow-[0_20px_44px_#604d1c40] max-[560px]:w-[clamp(110px,31vw,126px)]"
            style={{ transform: "translate(90px, 5px) rotate(9deg)", animationDelay: "0s" }}
          />
          <img
            src="/hero-locket-front.jpg"
            alt=""
            aria-hidden="true"
            className="hero-image-bob absolute z-10 w-[145px] rounded-[20px] border-4 border-[#fff9e8] object-cover shadow-[0_20px_44px_#604d1c40] max-[560px]:w-[clamp(110px,31vw,126px)]"
            style={{ transform: "translate(-90px, -2px) rotate(-5deg)", animationDelay: "-0.8s" }}
          />
          <img
            src="/hero-locket-center.jpg"
            alt=""
            aria-hidden="true"
            className="hero-image-bob absolute z-20 w-[145px] rounded-[20px] border-4 border-[#fff9e8] object-cover shadow-[0_20px_44px_#604d1c40] max-[560px]:w-[clamp(110px,31vw,126px)]"
            style={{ transform: "translateY(-8px) rotate(1deg)", animationDelay: "-1.6s" }}
          />
          <span className="absolute left-[7%] top-[12%] z-30 grid h-12 w-12 rotate-[-12deg] place-items-center rounded-2xl border-4 border-white bg-[#f5bb18] text-2xl text-[#885400] shadow-lg" aria-hidden="true">♥</span>
          <span className="absolute bottom-[11%] right-[8%] z-30 grid h-12 w-12 rotate-[9deg] place-items-center rounded-2xl border-4 border-white bg-[#fff8e4] text-[22px] text-[#d18b00] shadow-lg" aria-hidden="true">✦</span>
        </div>
      </section>

      <div className="mx-5 mt-5 hidden rounded-[22px] border border-amber-200 bg-[#fff9c9] p-5 text-sm leading-6 text-amber-950 shadow-sm max-[767px]:mx-1 max-[767px]:flex max-[767px]:items-start max-[767px]:gap-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-700"><Info className="h-6 w-6"/></span><p><strong className="text-orange-800">LƯU Ý QUAN TRỌNG:</strong> Bạn sẽ không tốn phí duy trì và các gói trên đều được bảo hành theo gói.</p></div>

      <div className="-mx-4 overflow-hidden border-y border-amber-500/20 bg-gradient-to-r from-amber-400 to-yellow-500 py-3 text-amber-950 sm:-mx-6 lg:-mx-8 max-[767px]:hidden">
        <div className="flex min-w-max animate-[ticker_30s_linear_infinite] items-center gap-8 px-5 text-xs font-black uppercase tracking-[0.16em]">
          {[0, 1, 2].map((item) => (
            <span key={item} className="flex items-center gap-8">
              <span>Nâng cấp Locket Gold</span><Sparkles className="h-4 w-4" />
              <span>Tra cứu bằng username</span><Sparkles className="h-4 w-4" />
              <span>Tiện ích Locket</span><Sparkles className="h-4 w-4" />
              <span>Theo dõi đơn hàng</span><Sparkles className="h-4 w-4" />
            </span>
          ))}
        </div>
      </div>

      <section className="py-12 md:py-16 max-[767px]:hidden">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-700">Bắt đầu trong vài bước</p>
          <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Quy trình rõ ràng, dễ theo dõi</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Từ lựa chọn gói đến kiểm tra kết quả, thông tin thao tác được tập trung trên hệ thống.
          </p>
        </div>
        <div id="huong-dan" className="mx-auto mt-10 grid max-w-6xl scroll-mt-28 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {workflow.map((step) => {
            const Icon = step.icon;
            return (
              <Card key={step.number} className="group relative overflow-hidden border-amber-100 bg-white transition hover:-translate-y-1 hover:border-amber-300 hover:shadow-lg hover:shadow-amber-900/[0.06]">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 transition group-hover:bg-amber-400 group-hover:text-amber-950">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-2xl font-black text-amber-100">{step.number}</span>
                  </div>
                  <h3 className="mt-5 font-extrabold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.text}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section id="bang-gia" className="scroll-mt-24 rounded-[30px] border border-amber-100 bg-white/75 px-5 py-10 shadow-sm md:px-8 md:py-12 max-[767px]:mx-1 max-[767px]:mt-0 max-[767px]:rounded-[24px] max-[767px]:px-4 max-[767px]:py-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-700">Bảng giá cập nhật</p>
            <h2 className="mt-2 text-3xl font-black tracking-tight">Chọn gói Locket Gold</h2>
            <p className="mt-2 text-sm text-muted-foreground">Giá hiển thị theo bảng giá website; đơn hàng vẫn dùng gói và mức giá do API hiện tại xử lý.</p>
          </div>
          <Link href="/pricing" className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-800 hover:text-amber-950">
            Xem tất cả gói <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-7 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {STOREFRONT_PLANS.map((plan) => (
              <Card key={plan.id} className={`relative flex min-h-[460px] flex-col overflow-hidden rounded-[26px] ${plan.isTrial ? "border-amber-200 bg-[#fffdf8] shadow-lg shadow-amber-900/[0.06]" : plan.featured ? "border-amber-500 bg-[#fff9df] shadow-lg shadow-amber-900/[0.08]" : "border-amber-200 bg-[#fffdf8]"}`}>
                {!plan.isTrial && (
                  <Badge className="absolute right-5 top-5 border-amber-300 bg-amber-100 text-[9px] font-black uppercase tracking-wide text-amber-900">
                    {plan.featured ? "Best seller" : "iOS"}
                  </Badge>
                )}
                <CardHeader className="p-6 pb-0">
                  <div className="rounded-full border border-amber-300 bg-amber-100/70 px-3 py-1.5">
                    <span className="text-xs font-bold text-amber-900">
                      {plan.duration}
                    </span>
                  </div>
                  <CardTitle className="pt-2 text-base font-black uppercase tracking-wide text-[#34260e]">
                    {plan.title}
                  </CardTitle>
                  <p className={`pt-1 text-4xl font-black tracking-tight ${plan.isTrial ? "text-[#34260e]" : "text-amber-700"}`}>
                    {plan.priceLabel || formatVND(plan.price)}
                  </p>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col p-6 pt-4">
                  <div className="border-t border-amber-900/10" />
                  <ul className="mt-3 flex-1 space-y-3 text-sm text-[#68665f]">
                    {plan.features.map((benefit) => (
                      <li key={benefit} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                  {plan.isTrial ? (
                    <div className="mt-5">
                      <TrialActivationDialog />
                    </div>
                  ) : (
                    <div className="mt-5">
                      <PlanCheckoutDialog plan={plan} />
                    </div>
                  )}
                </CardContent>
              </Card>
          ))}
        </div>
      </section>

      <section id="tinh-nang" className="scroll-mt-24 py-12 md:py-16">
        <div>
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-700">Tiện ích</p>
            <h2 className="mt-3 text-3xl font-black leading-tight tracking-tight sm:text-4xl">
              Một nơi để quản lý nhiều tính năng.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
              Khám phá các tiện ích hỗ trợ DNS, ghi chú, khung ảnh, AI Key và tùy chỉnh widget.
            </p>
          </div>
          <div className="mt-8 grid items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-6">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <article key={feature.title} className="flex h-full flex-col rounded-2xl border border-amber-100 bg-white p-4 transition hover:border-amber-300 hover:shadow-md hover:shadow-amber-900/[0.04]">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-black text-amber-300">0{index + 1}</span>
                  </div>
                  <h3 className="mt-3 min-h-10 text-sm font-extrabold">{feature.title}</h3>
                  <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{feature.text}</p>
                </article>
              );
            })}
          </div>
        </div>
        <PurchasedFeaturesManager />
      </section>

      <section id="ho-tro" className="scroll-mt-24 rounded-[30px] bg-[#26221d] px-5 py-12 text-white md:px-9">
        <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-300">Bạn cần hỗ trợ?</p>
            <h2 className="mt-2 text-3xl font-black">Bắt đầu từ username Locket của bạn.</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/65">
              Tra cứu tài khoản, chọn gói phù hợp và xem trạng thái đơn trong mục kích hoạt.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/lookup">
              <Button className="h-11 gap-2 bg-amber-400 font-extrabold text-amber-950 hover:bg-amber-300">
                Kích hoạt ngay <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="https://zalo.me/0768057164" target="_blank" rel="noopener noreferrer" aria-label="Liên hệ hỗ trợ qua Zalo">
              <Button variant="outline" className="h-11 gap-2 border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white">
                <img src="/zalo-logo.svg" alt="" className="h-6 w-6 rounded-md" />
                Liên hệ Zalo
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl py-16 md:py-20">
        <div className="text-center">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-700">Giải đáp</p>
          <h2 className="mt-3 text-3xl font-black tracking-tight">Câu hỏi thường gặp</h2>
        </div>
        <div className="mt-8 divide-y divide-amber-100 border-y border-amber-100">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">
                {faq.question}
                <ArrowRight className="h-4 w-4 shrink-0 text-amber-700 transition-transform group-open:rotate-90" />
              </summary>
              <p className="max-w-3xl pt-3 text-sm leading-6 text-muted-foreground">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-amber-100 py-7 text-xs text-muted-foreground">
        <span className="font-black tracking-tight text-foreground">Locket Gold</span>
        <span>© 2026 Locket Gold. Dịch vụ hỗ trợ nâng cấp tài khoản ứng dụng Locket. Phát triển bởi Trần Công Huy.</span>
      </footer>
    </div>
  );
}
