/** Ghi chú tệp: mã nguồn cho src/app/layout.tsx; mô tả trách nhiệm chính của module. */
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/layout/providers";
import { AppShell } from "@/components/layout/app-shell";
import { ReloadSplash } from "@/components/layout/reload-splash";

const inter = Inter({ subsets: ["latin", "vietnamese"] });

export const metadata: Metadata = {
  title: "Locket Gold | Nâng cấp và quản lý Locket",
  description: "Khám phá gói Locket Gold, tra cứu tài khoản và theo dõi yêu cầu của bạn.",
};/** Ghi chú: component React RootLayout đảm nhận phần giao diện tương ứng. */


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className={inter.className}>
        <Providers>
          <ReloadSplash />
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
