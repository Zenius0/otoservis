"use client";

import { FileText } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useShop } from "./AuthGate";
import { ConfirmButton, secondaryClass, useAction } from "./ui";

export function Settings() {
  const { isOwner } = useShop();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Ayarlar</h1>

      {supabase && isOwner && <Team />}
      {supabase && isOwner && (
        <p className="text-slate-300">Son işlem tarihinden 10 yıl geçen kayıtlar, siz uygulamayı açınca otomatik silinir.</p>
      )}

      <Link href="/kvkk" className={secondaryClass}><FileText size={22} /> KVKK Aydınlatma Metni</Link>
    </div>
  );
}

type Member = { user_id: string; name: string; role: string };

function Team() {
  const [members, setMembers] = useState<Member[]>([]);
  const [code, setCode] = useState("");
  const [expired, setExpired] = useState(false);
  const { run, toast } = useAction();

  const load = useCallback(async () => {
    const [m, i] = await Promise.all([
      supabase!.from("shop_members").select("user_id,name,role"),
      supabase!.from("shop_invites").select("code,expires_at").maybeSingle(),
    ]);
    setMembers(m.data ?? []);
    setCode(i.data?.code ?? "");
    setExpired(!!i.data && Date.parse(i.data.expires_at) < Date.now());
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- durum, ağ yanıtından sonra güncellenir
    void load();
  }, [load]);

  return (
    <section className="card space-y-3">
      <h2 className="text-xl font-extrabold">Çıraklar</h2>
      <p className="text-slate-300">Çırak kendi hesabını açıp bu kodu girer. Kod 7 gün geçerlidir ve bir çırak katılınca yenilenir. Çırak kayıt ekler ve düzeltir; silemez, ayarları değiştiremez.</p>
      <p className="select-all rounded-xl bg-white p-3 text-center font-mono text-2xl font-black text-black">{code || "—"}</p>
      {expired && <p className="font-bold text-amber-300">Bu kodun süresi doldu. Yeni kod almak için &quot;Kodu Yenile&quot;ye basın.</p>}
      <ConfirmButton confirmText="Eski kod çalışmayacak. Tekrar basın" onConfirm={() => run(async () => {
        const { error } = await supabase!.rpc("renew_invite");
        if (error) throw new Error(error.message);
        await load();
      }, "Yeni kod hazır")}>Kodu Yenile</ConfirmButton>
      {members.filter((m) => m.role === "cirak").map((m) => (
        <div key={m.user_id} className="space-y-2 rounded-xl bg-line p-3">
          <p className="font-bold">{m.name || "Çırak"}</p>
          <ConfirmButton onConfirm={() => run(async () => {
            const { error } = await supabase!.from("shop_members").delete().eq("user_id", m.user_id);
            if (error) throw new Error(error.message);
            await load();
          })}>Dükkandan Çıkar</ConfirmButton>
        </div>
      ))}
      {toast}
    </section>
  );
}
