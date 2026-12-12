/** Ghi chú tệp: các thao tác DNS và hướng dẫn dùng chung sau khi kích hoạt gói. */
"use client";

import Link from "next/link";
import { BookOpen, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

type DnsSuccessActionsProps = {
  dnsUrl?: string | null;
};

/** Ghi chú: hiển thị nút mở cấu hình DNS và liên kết tới hướng dẫn. */
export function DnsSuccessActions({ dnsUrl }: DnsSuccessActionsProps) {
  let installUrl: string | null = null;
  if (dnsUrl) {
    try {
      const parsedUrl = new URL(dnsUrl);
      if (parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:") {
        installUrl = parsedUrl.href;
      }
    } catch {
      installUrl = null;
    }
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      {installUrl ? (
        <Button
          asChild
          className="h-11 rounded-xl bg-amber-500 font-bold text-white hover:bg-amber-600"
        >
          <a href={installUrl} rel="noreferrer" target="_blank">
            <ExternalLink className="mr-2 h-4 w-4" />
            Cài đặt DNS
          </a>
        </Button>
      ) : (
        <Button type="button" className="h-11 rounded-xl" disabled>
          DNS chưa sẵn sàng
        </Button>
      )}
      <Button asChild variant="outline" className="h-11 rounded-xl border-amber-300">
        <Link href="/guide#huong-dan-dns">
          <BookOpen className="mr-2 h-4 w-4" />
          Hướng dẫn
        </Link>
      </Button>
    </div>
  );
}
