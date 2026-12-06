"use client";

import { Download, FileText, Plus, Upload, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { backupAgeDays, downloadBackup, restoreBackup } from "@/lib/backup";
import { storage } from "@/lib/storage";
import { demoAdmin } from "@/lib/storage-demo";
import { supabase } from "@/lib/supabase";
import { useShopData } from "@/lib/use-shop-data";
import { useShop } from "./AuthGate";
import { DEFAULT_SERVICES } from "./forms";
import { LoadState } from "./LoadState";
import { ConfirmButton, secondaryClass, useAction } from "./ui";

export function Settings() {
  const { data, error, reload } = useShopData();
  const { isOwner } = useShop();
  const { run, toast } = useAction();
  const [name, setName] = useState("");

  if (!data) return <LoadState error={error} onRetry={reload} />;
  const custom = data.customServices;
  const saveCustom = (list: string[]) => run(async () => { await storage.saveCustomServices(list); await reload(); });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Ayarlar</h1>

      {isOwner && (
        <section className="card space-y-3">
          <h2 className="text-xl font-extrabold">Dükkanın İşlem Etiketleri</h2>
          {custom.map((s) => (
            <div key={s} className="flex items-center justify-between rounded-xl bg-line pl-4 font-bold">
              {s}
              <button aria-label={`${s} etiketini sil`} className="flex size-14 items-center justify-center" onClick={() => saveCustom(custom.filter((x) => x !== s))}><X /></button>
            </div>
          ))}
          <form className="flex gap-3" onSubmit={(e) => {
            e.preventDefault();
            const value = name.trim();
            if (!value || [...DEFAULT_SERVICES, ...custom].includes(value)) return;
            void saveCustom([...custom, value]).then((ok) => ok && setName(""));
          }}>
            <input className="field min-w-0" placeholder="Örn. Klima Gazı" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
            <button aria-label="Etiket ekle" className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-accent text-ink"><Plus /></button>
          </form>
        </section>
      )}

      {supabase && isOwner && <Team />}

      {isOwner && (
        <section className="card space-y-3">
          <h2 className="text-xl font-extrabold">Yedek</h2>
          <p className="text-slate-300">
            {storage.mode === "demo"
              ? "Demo Modu'nda kayıtlar yalnızca bu telefondadır. Düzenli yedek alın."
              : "Kayıtlar sunucuda saklanır. İsterseniz bir kopyasını indirin (fotoğraflar hariç)."}
          </p>
          <p className="font-bold">{Number.isFinite(backupAgeDays()) ? `Son yedek: ${backupAgeDays()} gün önce` : "Henüz yedek alınmadı"}</p>
          <button className={secondaryClass} onClick={() => run(downloadBackup, "Yedek indirildi")}><Download size={22} /> Yedek İndir</button>
          {storage.mode === "demo" && (
            <>
              <label className={secondaryClass}>
                <Upload size={22} /> Yedekten Geri Yükle
                <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file && window.confirm("Mevcut kayıtlar yedektekilerle değiştirilecek. Devam edilsin mi?")) {
                    void run(async () => { await restoreBackup(file); await reload(); }, "Yedek yüklendi");
                  }
                }} />
              </label>
              <ConfirmButton confirmText="Tüm kayıtlar silinecek. Tekrar basın"
                onConfirm={() => run(async () => { await demoAdmin.startEmpty(); await reload(); }, "Boş defter hazır")}>
                Örnekleri Sil, Boş Başla
              </ConfirmButton>
              <ConfirmButton confirmText="Kayıtların yerine örnekler gelecek. Tekrar basın"
                onConfirm={() => run(async () => { await demoAdmin.loadSamples(); await reload(); }, "Örnek veriler yüklendi")}>
                Örnek Verileri Geri Yükle
              </ConfirmButton>
            </>
          )}
        </section>
      )}

      <Link href="/kvkk" className={secondaryClass}><FileText size={22} /> KVKK Aydınlatma Metni</Link>
      {toast}
    </div>
  );
}

type Member = { user_id: string; name: string; role: string };

function Team() {
  const [members, setMembers] = useState<Member[]>([]);
  const [code, setCode] = useState("");
  const { run, toast } = useAction();

  const load = useCallback(async () => {
    const [m, i] = await Promise.all([
      supabase!.from("shop_members").select("user_id,name,role"),
      supabase!.from("shop_invites").select("code").maybeSingle(),
    ]);
    setMembers(m.data ?? []);
    setCode(i.data?.code ?? "");
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- durum, ağ yanıtından sonra güncellenir
    void load();
  }, [load]);

  return (
    <section className="card space-y-3">
      <h2 className="text-xl font-extrabold">Çıraklar</h2>
      <p className="text-slate-300">Çırak kendi hesabını açıp bu kodu girer. Kayıt ekler ve düzeltir; silemez, ayarları değiştiremez.</p>
      <p className="select-all rounded-xl bg-white p-3 text-center font-mono text-2xl font-black text-black">{code || "—"}</p>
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
