"use client";

import { useState } from "react";
import { privacyNotice } from "@/lib/kvkk";
import { useShop } from "./AuthGate";
import { secondaryClass, useAction } from "./ui";

export function Kvkk() {
  const { shopName } = useShop();
  const text = privacyNotice(shopName);
  const { run, toast } = useAction();
  const [open] = useState(() => () => window.print());
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">KVKK Aydınlatma Metni</h1>
      <p className="rounded-xl border-2 border-amber-300 p-3 font-bold text-amber-300">
        Bu bir taslaktır. Köşeli parantezli yerleri doldurup bir hukukçuya kontrol ettirin.
      </p>
      <article className="card whitespace-pre-wrap">{text}</article>
      <button className={secondaryClass} onClick={() => run(() => navigator.clipboard.writeText(text), "Kopyalandı")}>Metni Kopyala</button>
      <button className={secondaryClass} onClick={open}>Yazdır (dükkana asmak için)</button>
      {toast}
    </div>
  );
}
