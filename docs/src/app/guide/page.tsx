/** Ghi chú tệp: trang hướng dẫn cài đặt DNS cho Locket trên iPhone/iPad. */
import { Link2, RefreshCw, Settings, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const dnsWorkflow = [
  {
    number: "01",
    icon: Link2,
    title: "B1: Mở link DNS",
    text: "Chép link DNS ra hẳn Safari và truy cập link DNS - Cho Phép",
  },
  {
    number: "02",
    icon: Settings,
    title: "B2: Cài đặt cấu hình",
    text: "Vào CÀI ĐẶT - CÀI ĐẶT CHUNG - QUẢN LÝ VPN & THIẾT BỊ → Cài đặt cấu hình DNS vừa cho phép",
  },
  {
    number: "03",
    icon: ShieldCheck,
    title: "B3: Bật tin cậy chứng nhận",
    text: "Quay lại CÀI ĐẶT CHUNG - GIỚI THIỆU - CÀI ĐẶT TIN CẬY CHỨNG NHẬN - Bật LOCKET PRIVATE CA",
  },
  {
    number: "04",
    icon: RefreshCw,
    title: "B4: Cài đặt lại Locket",
    text: "Xoá Locket tải lại và hưởng thụ",
  },
];

/** Ghi chú: trang hướng dẫn chi tiết cài đặt DNS theo từng bước. */
export default function GuidePage() {
  return (
    <section className="space-y-8 py-8">
      <header className="mx-auto max-w-3xl text-center">
        <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-700">
          Hướng dẫn
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
          Cài đặt DNS trên iPhone/iPad
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Thực hiện lần lượt các bước sau khi đã nhận được link DNS.
        </p>
      </header>

      <div id="huong-dan-dns" className="mx-auto grid max-w-6xl scroll-mt-28 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {dnsWorkflow.map((step) => {
          const Icon = step.icon;
          return (
            <Card
              key={step.number}
              className="group relative overflow-hidden border-amber-100 bg-white transition hover:-translate-y-1 hover:border-amber-300 hover:shadow-lg hover:shadow-amber-900/[0.06]"
            >
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 transition group-hover:bg-amber-400 group-hover:text-amber-950">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-2xl font-black text-amber-100">{step.number}</span>
                </div>
                <h2 className="mt-5 font-extrabold">{step.title}</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.text}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
