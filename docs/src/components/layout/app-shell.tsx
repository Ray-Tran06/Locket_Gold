/** Header and primary app navigation. */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BookOpen,
  Search,
  Sparkles,
  KeyRound,
  Home,
  Tags,
  MessageCircle,
  Menu,
  Heart,
} from "lucide-react";
import { SERVER_API_KEY_CONFIGURED, useAuthStore } from "@/store/use-auth-store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FallingHearts } from "@/components/layout/falling-hearts";

const NAV_ITEMS = [
  { href: "/", label: "Trang chủ", icon: Home },
  { href: "/lookup", label: "Kích hoạt", icon: Search },
  { href: "/pricing", label: "Bảng giá", icon: Tags },
  { href: "/guide", label: "Hướng dẫn", icon: BookOpen },
  { href: "/#tinh-nang", label: "Tính năng", icon: Sparkles },
  { href: "/#ho-tro", label: "Hỗ trợ", icon: MessageCircle },
];


export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const apiKey = useAuthStore((s) => s.apiKey);
  const apiReady = Boolean(apiKey) || SERVER_API_KEY_CONFIGURED;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("/");

  useEffect(() => {
    if (pathname !== "/") return;

    const sections = [
      { id: "trang-chu", href: "/" },
      { id: "bang-gia", href: "/pricing" },
      { id: "tinh-nang", href: "/#tinh-nang" },
      { id: "ho-tro", href: "/#ho-tro" },
    ];

    const updateActiveSection = () => {
      const readingLine = window.scrollY + 150;
      let currentHref = sections[0].href;

      for (const section of sections) {
        const element = document.getElementById(section.id);
        if (element && element.getBoundingClientRect().top + window.scrollY <= readingLine) {
          currentHref = section.href;
        }
      }

      setActiveSection(currentHref);
    };

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection);
    window.addEventListener("hashchange", updateActiveSection);
    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
      window.removeEventListener("hashchange", updateActiveSection);
    };
  }, [pathname]);

  const isNavItemActive = (href: string) => {
    if (pathname === "/") return activeSection === href;
    return !href.startsWith("/#") && href !== "/" && pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 shadow-sm shadow-amber-950/[0.025] backdrop-blur-xl max-[767px]:bg-[#fff9c9]">
        <div className="mx-auto grid h-[68px] max-w-[1440px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-4 sm:px-6 lg:px-8 max-[767px]:h-[64px] max-[767px]:grid-cols-[1fr_auto] max-[767px]:px-4">
          <Link href="/" className="flex min-w-0 shrink-0 items-center gap-3 max-[767px]:gap-2">
            <img src="/locket-heart.jpg" alt="Locket Gold" className="h-14 w-14 shrink-0 rounded-2xl object-cover max-[767px]:hidden" style={{ borderRadius: "18px" }} />
            <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-amber-400 text-amber-700 shadow-sm max-[767px]:grid" aria-hidden="true"><Heart className="h-6 w-6 fill-current" /></span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 max-[767px]:flex-nowrap max-[767px]:gap-x-1.5">
                <span className="text-base font-black tracking-tight sm:text-lg max-[767px]:text-[15px]">Locket Gold</span>
                <span className="text-amber-500">♥</span>
                <span className="rounded-full border border-amber-500 bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold leading-none tracking-wide text-amber-900">CHÍNH HÃNG</span>
              </span>
              <span className="hidden text-sm font-medium text-muted-foreground sm:block max-[767px]:block max-[767px]:whitespace-nowrap max-[767px]:text-[10px] max-[767px]:leading-4">
                Nâng cấp tài khoản nhanh chóng
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-0.5 justify-self-center xl:flex" aria-label="Điều hướng chính">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setActiveSection(item.href)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-semibold transition-colors 2xl:px-3 2xl:text-[13px]",
                    active
                      ? "bg-amber-100 text-amber-900"
                      : "text-muted-foreground hover:bg-amber-50 hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2 justify-self-end max-[767px]:hidden">
            {!apiReady && (
              <Link href="/settings">
                <Button size="sm" variant="outline" className="gap-1.5 border-amber-300 bg-white font-semibold hover:bg-amber-50">
                  <KeyRound className="h-4 w-4 text-amber-700" />
                  <span className="hidden sm:inline">Kết nối API</span>
                  <span className="sm:hidden">API Key</span>
                </Button>
              </Link>
            )}
          </div>
          <div className="hidden items-center gap-4 text-slate-700 max-[767px]:flex">
            <button aria-label={mobileMenuOpen ? "Đóng menu" : "Mở menu"} onClick={() => setMobileMenuOpen((open) => !open)} className="p-1"><Menu className="h-7 w-7" /></button>
          </div>
        </div>

        <nav className="flex justify-center gap-1 overflow-x-auto border-t border-border/50 px-3 py-2 xl:hidden max-[767px]:hidden" aria-label="Điều hướng di động">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavItemActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                  onClick={() => setActiveSection(item.href)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold",
                  active ? "bg-amber-100 text-amber-900" : "text-muted-foreground hover:bg-amber-50"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        {mobileMenuOpen && <nav className="absolute left-0 right-0 z-40 grid gap-1 border-t border-amber-200 bg-[#fff9c9] p-3 shadow-lg md:hidden" aria-label="Menu di động">
          {NAV_ITEMS.map((item) => <Link key={item.href} onClick={() => { setMobileMenuOpen(false); setActiveSection(item.href); }} href={item.href} aria-current={isNavItemActive(item.href) ? "page" : undefined} className={cn("rounded-xl px-4 py-3 text-sm font-bold", isNavItemActive(item.href) ? "bg-amber-100 text-amber-900" : "text-slate-700 hover:bg-white/70")}>{item.label}</Link>)}
        </nav>}
      </header>

      <FallingHearts />

      {!apiReady && pathname !== "/settings" && (
        <div className="border-b border-amber-200 bg-amber-50/90 px-4 py-2.5 text-sm text-amber-950">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 sm:px-2">
            <span>
              Chưa kết nối Bearer API Key. Kết nối API để tải dữ liệu và sử dụng các thao tác.
            </span>
            <Link href="/settings" className="font-bold text-amber-800 underline decoration-amber-400 underline-offset-2">
              Cấu hình API
            </Link>
          </div>
        </div>
      )}

      <main className="site-main mx-auto min-h-[calc(100vh-68px)] w-full max-w-[1440px] px-4 py-6 pb-24 sm:px-6 md:py-8 lg:px-8 max-[767px]:px-4 max-[767px]:py-4 max-[767px]:pb-28">
        {children}
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-50 hidden h-[82px] items-end justify-center rounded-t-[26px] border-t border-slate-100 bg-white/95 px-1 pb-2 pt-1 shadow-[0_-5px_24px_rgba(25,35,55,.09)] backdrop-blur max-[767px]:flex md:hidden" aria-label="Điều hướng nhanh">
        <Link href="/" onClick={() => setActiveSection("/")} aria-current={isNavItemActive("/") ? "page" : undefined} className={`flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1 text-[10px] font-semibold leading-none ${isNavItemActive("/") ? "text-amber-600" : "text-slate-400"}`}><Home className="h-[22px] w-[22px]"/><span className="whitespace-nowrap">Trang chủ</span></Link>
        <Link href="/pricing" onClick={() => setActiveSection("/pricing")} aria-current={isNavItemActive("/pricing") ? "page" : undefined} className={`flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1 text-[10px] font-semibold leading-none ${isNavItemActive("/pricing") ? "text-amber-600" : "text-slate-400"}`}><Tags className="h-[22px] w-[22px]"/><span className="whitespace-nowrap">Bảng giá</span></Link>
        <Link href="/" aria-label="Locket Gold" className="-mt-6 flex min-w-0 flex-1 flex-col items-center justify-end gap-1 text-amber-600"><span className="grid h-16 w-16 place-items-center rounded-full border-[2px] border-amber-400 bg-white shadow-[0_2px_10px_rgba(180,130,20,.16)]"><Heart className="h-7 w-7 fill-pink-100 text-pink-300"/></span><span className="whitespace-nowrap text-[10px] font-bold leading-none">Locket Gold</span></Link>
        <Link href="/guide" onClick={() => setActiveSection("/guide")} aria-current={isNavItemActive("/guide") ? "page" : undefined} className={`flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1 text-[10px] font-semibold leading-none ${isNavItemActive("/guide") ? "text-amber-600" : "text-slate-400"}`}><BookOpen className="h-[22px] w-[22px]"/><span className="whitespace-nowrap">Hướng dẫn</span></Link>
        <Link href="/#ho-tro" onClick={() => setActiveSection("/#ho-tro")} aria-current={isNavItemActive("/#ho-tro") ? "page" : undefined} className={`flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1 text-[10px] font-semibold leading-none ${isNavItemActive("/#ho-tro") ? "text-amber-600" : "text-slate-400"}`}><MessageCircle className="h-[22px] w-[22px]"/><span className="whitespace-nowrap">Hỗ trợ</span></Link>
      </nav>
    </div>
  );
}
