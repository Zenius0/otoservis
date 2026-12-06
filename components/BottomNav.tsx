"use client";

import { BellRing, Car, CirclePlus, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { resetTabs } from "@/lib/tab-reset";

const TABS = [
  { href: "/", label: "Yeni Kayıt", icon: CirclePlus },
  { href: "/gecmis", label: "Araçlar", icon: Car },
  { href: "/hatirlatmalar", label: "Hatırlatma", icon: BellRing },
  { href: "/veresiye", label: "Veresiye", icon: Wallet },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto grid max-w-md grid-cols-4 border-t border-line bg-ink pb-[env(safe-area-inset-bottom)] print:hidden">
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link key={href} href={href} onClick={resetTabs} aria-current={active ? "page" : undefined}
            className={`flex min-h-20 flex-col items-center justify-center gap-1 border-t-4 text-[13px] font-bold ${active ? "border-accent text-accent" : "border-transparent text-slate-300"}`}>
            <Icon size={28} strokeWidth={2.25} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
