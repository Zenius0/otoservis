"use client";

import { Settings, Wrench } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { storage } from "@/lib/storage";
import { AuthGate, useShop } from "./AuthGate";
import { BottomNav } from "./BottomNav";

function Header() {
  const { shopName, signOut } = useShop();
  return (
    <header className="flex items-center gap-3 border-b border-line px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] print:hidden">
      <span className="rounded-xl bg-accent p-2 text-ink"><Wrench size={24} strokeWidth={2.5} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-xl font-extrabold leading-tight">UstaTakip</p>
        <p className="truncate text-sm text-slate-300">{shopName}</p>
      </div>
      {storage.mode === "demo" ? (
        <span className="rounded-full border border-accent px-3 py-1 text-xs font-bold text-accent">Demo Modu</span>
      ) : (
        <button onClick={signOut} className="min-h-11 rounded-xl border border-line px-3 text-sm font-bold">Çıkış</button>
      )}
      <Link href="/ayarlar" aria-label="Ayarlar" className="flex size-12 items-center justify-center rounded-xl border border-line">
        <Settings size={26} />
      </Link>
    </header>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Geliştirme sırasında eski dosyaların önbellekten gelmemesi için yalnızca yayın sürümünde.
    if (process.env.NODE_ENV === "production") void navigator.serviceWorker?.register("/sw.js");
    // Tarayıcıdan, yer açmak için kayıtları silmemesini iste.
    void navigator.storage?.persist?.();
  }, []);

  return (
    <div className="mx-auto min-h-screen max-w-md bg-ink shadow-2xl shadow-black sm:border-x sm:border-line">
      <AuthGate>
        <Header />
        <main className="px-4 pb-[calc(env(safe-area-inset-bottom)+7rem)] pt-4">{children}</main>
        <BottomNav />
      </AuthGate>
    </div>
  );
}
