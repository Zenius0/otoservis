"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { DPA_VERSION } from "@/lib/dpa";
import { selectShop } from "@/lib/storage-supabase";
import { supabase } from "@/lib/supabase";
import { DpaCheckbox, DpaText } from "./DpaText";

export type MyShop = { id: string; name: string; role: string; active: boolean };
type Shop = {
  shopName: string; shopId: string; isOwner: boolean; signOut: () => void;
  /** Hesabın bağlı olduğu tüm dükkanlar (şubeler). */
  shops: MyShop[];
  switchShop: (id: string) => Promise<void>;
  addShop: () => void;
};

const DEMO_SHOP: Shop = {
  shopName: "Ahmet Oto Servis", shopId: "demo", isOwner: true, signOut: () => {},
  shops: [], switchShop: async () => {}, addShop: () => {},
};
const ShopContext = createContext<Shop>(DEMO_SHOP);
export const useShop = () => useContext(ShopContext);

/** Demo Modu'nda doğrudan geçer; Supabase'de giriş ve dükkan kaydı ister (RLS için gerekli). */
export function AuthGate({ children }: { children: React.ReactNode }) {
  if (!supabase) return <ShopContext value={DEMO_SHOP}>{children}</ShopContext>;
  return <SupabaseGate>{children}</SupabaseGate>;
}

/** İnternet yokken uygulama açılabilsin diye son giriş yapılan dükkan saklanır. */
type Cached = { userId: string; shopId: string; shopName: string; isOwner: boolean; shops?: MyShop[] };
const SHOP_KEY = "ustatakip-shop";
const cachedShop = (): Cached | null => JSON.parse(window.localStorage.getItem(SHOP_KEY) ?? "null");

type State =
  | { step: "loading" }
  | { step: "shop" }
  | ({ step: "dpa" } & Cached)
  | { step: "error"; message: string }
  | ({ step: "ready" } & Cached);

function SupabaseGate({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [recovering, setRecovering] = useState(false);
  const [adding, setAdding] = useState(false);
  const [state, setState] = useState<State>({ step: "loading" });

  useEffect(() => {
    const { data } = supabase!.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      // Oturum çevrimdışıyken yenilenemezse son kullanıcıyla devam et.
      setUserId(session?.user.id ?? (navigator.onLine ? null : (cachedShop()?.userId ?? null)));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const loadShop = useCallback(async (id: string) => {
    const { data, error, status } = await supabase!.rpc("my_shops");
    if (error) {
      const cached = cachedShop();
      if ((status === 0 || !navigator.onLine) && cached?.userId === id) {
        selectShop(cached.shopId);
        setState({ step: "ready", ...cached });
      } else setState({ step: "error", message: error.message });
      return;
    }
    const shops = (data ?? []) as (MyShop & { dpa_version: string | null })[];
    const current = shops.find((s) => s.active) ?? shops[0];
    if (!current) return setState({ step: "shop" });
    const isOwner = current.role === "usta";
    const next = {
      userId: id, shopId: current.id, shopName: current.name, isOwner,
      shops: shops.map(({ id, name, role, active }) => ({ id, name, role, active })),
    };
    window.localStorage.setItem(SHOP_KEY, JSON.stringify(next));
    selectShop(current.id);
    // Sözleşmeyi henüz kabul etmemiş (eski) dükkanlarda sahibi kabul etmeden devam edilmez.
    setState({ step: isOwner && !current.dpa_version ? "dpa" : "ready", ...next });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- durum, ağ yanıtından sonra güncellenir
    if (userId) void loadShop(userId);
  }, [userId, loadShop]);

  function signOut() {
    // Paylaşılan telefonda müşteri verisi kalmasın. Gönderilmemiş kayıtlar korunur.
    const cached = cachedShop();
    if (cached) window.localStorage.removeItem(`ustatakip-cache-${cached.shopId}`);
    window.localStorage.removeItem(SHOP_KEY);
    void supabase!.auth.signOut({ scope: "local" });
  }

  if (recovering) return <NewPassword onDone={() => setRecovering(false)} />;
  if (userId === null) return <LoginForm />;
  if (userId && state.step === "ready" && state.userId === userId) {
    const switchShop = async (shopId: string) => {
      const { error } = await supabase!.rpc("switch_shop", { p_shop: shopId });
      if (error) throw new Error(error.message);
      window.location.reload(); // tüm ekranlar yeni dükkanın verisiyle açılsın
    };
    return (
      <ShopContext value={{
        shopName: state.shopName, shopId: state.shopId, isOwner: state.isOwner, signOut,
        shops: state.shops ?? [], switchShop, addShop: () => setAdding(true),
      }}>
        {children}
      </ShopContext>
    );
  }
  if (userId && adding) {
    return <ShopForm onDone={() => window.location.reload()} onSignOut={() => setAdding(false)} cancelLabel="Vazgeç" />;
  }
  if (userId && state.step === "dpa") return <DpaGate shopId={state.shopId} onDone={() => loadShop(userId)} onSignOut={signOut} />;
  if (userId && state.step === "shop") return <ShopForm onDone={() => loadShop(userId)} onSignOut={signOut} />;
  if (userId && state.step === "error") {
    return (
      <Screen title="Bağlantı sorunu">
        <p role="alert" className="text-red-300">{state.message}</p>
        <button className="btn-primary" onClick={() => loadShop(userId)}>Tekrar Dene</button>
        <button className="min-h-12 w-full font-bold text-slate-300" onClick={signOut}>Çıkış Yap</button>
      </Screen>
    );
  }
  return <Screen title="Yükleniyor…" />;
}

function Screen({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col justify-center gap-4 p-6">
      <p className="font-extrabold text-accent">UstaTakip</p>
      <h1 className="text-3xl font-extrabold">{title}</h1>
      {children}
    </div>
  );
}

const linkClass = "min-h-12 w-full cursor-pointer font-bold text-slate-300 underline";

function useSubmit() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const handle = (action: () => Promise<string | void>) => async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy(true);
    setMessage((await action()) ?? "");
    setBusy(false);
  };
  return { message, busy, handle };
}

/** Şifre yenileme e-postası yalnızca e-posta altyapısı kuruluysa ("on") açılır. */
const PASSWORD_EMAIL = process.env.NEXT_PUBLIC_PASSWORD_EMAIL === "on";

function LoginForm() {
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { message, busy, handle } = useSubmit();
  const title = { in: "Giriş Yap", up: "Yeni Hesap", forgot: "Şifremi Unuttum" }[mode];

  const submit = handle(async () => {
    if (mode === "forgot") {
      const { error } = await supabase!.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
      return error?.message ?? "Şifre yenileme bağlantısı e-postanıza gönderildi.";
    }
    const credentials = { email, password };
    const { data, error } = mode === "up"
      ? await supabase!.auth.signUp({ ...credentials, options: { emailRedirectTo: window.location.origin } })
      : await supabase!.auth.signInWithPassword(credentials);
    if (error) return error.message;
    if (!data.session) return "E-postanıza gelen onay bağlantısına tıklayıp giriş yapın.";
  });

  return (
    <Screen title={title}>
      <form onSubmit={submit} className="space-y-4">
        <input className="field" type="email" required autoComplete="email" placeholder="E-posta" value={email} onChange={(e) => setEmail(e.target.value)} />
        {mode !== "forgot" && (
          <input className="field" type="password" required minLength={6} placeholder="Şifre" value={password}
            autoComplete={mode === "up" ? "new-password" : "current-password"} onChange={(e) => setPassword(e.target.value)} />
        )}
        {message && <p role="alert" className="text-amber-300">{message}</p>}
        <button className="btn-primary" disabled={busy}>{{ in: "Giriş Yap", up: "Hesap Aç", forgot: "Bağlantı Gönder" }[mode]}</button>
      </form>
      <button className={linkClass} onClick={() => setMode(mode === "in" ? "up" : "in")}>
        {mode === "in" ? "Hesabım yok, yeni hesap aç" : "Giriş ekranına dön"}
      </button>
      {mode === "in" && PASSWORD_EMAIL && <button className={linkClass} onClick={() => setMode("forgot")}>Şifremi unuttum</button>}
      {mode === "in" && !PASSWORD_EMAIL && <p className="text-center text-slate-400">Şifrenizi unuttuysanız UstaTakip destek hattına yazın.</p>}
    </Screen>
  );
}

/** Sözleşmeden önce açılmış dükkanlar için: sahibi kabul edene kadar uygulama açılmaz. */
function DpaGate({ shopId, onDone, onSignOut }: { shopId: string; onDone: () => void; onSignOut: () => void }) {
  const [accepted, setAccepted] = useState(false);
  const { message, busy, handle } = useSubmit();
  const submit = handle(async () => {
    if (!accepted) return "Devam etmek için sözleşmeyi kabul edin";
    const { error } = await supabase!.from("shops").update({ dpa_version: DPA_VERSION }).eq("id", shopId);
    if (error) return error.message;
    onDone();
  });
  return (
    <Screen title="Veri İşleme Sözleşmesi">
      <p className="text-slate-300">Müşteri verilerini sizin adınıza sakladığımız için kabulünüz gerekiyor.</p>
      <form onSubmit={submit} className="space-y-4">
        <DpaText />
        <DpaCheckbox checked={accepted} onChange={setAccepted} />
        {message && <p role="alert" className="text-amber-300">{message}</p>}
        <button className="btn-primary" disabled={busy}>Kabul Et ve Devam Et</button>
      </form>
      <button className={linkClass} onClick={onSignOut}>Çıkış Yap</button>
    </Screen>
  );
}

function NewPassword({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const { message, busy, handle } = useSubmit();
  return (
    <Screen title="Yeni Şifre">
      <form className="space-y-4" onSubmit={handle(async () => {
        const { error } = await supabase!.auth.updateUser({ password });
        if (error) return error.message;
        onDone();
      })}>
        <input className="field" type="password" required minLength={6} autoComplete="new-password" placeholder="Yeni şifre" value={password} onChange={(e) => setPassword(e.target.value)} />
        {message && <p role="alert" className="text-red-300">{message}</p>}
        <button className="btn-primary" disabled={busy}>Şifreyi Kaydet</button>
      </form>
    </Screen>
  );
}

function ShopForm({ onDone, onSignOut, cancelLabel = "Çıkış Yap" }: { onDone: () => void; onSignOut: () => void; cancelLabel?: string }) {
  const [joining, setJoining] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [accepted, setAccepted] = useState(false);
  const { message, busy, handle } = useSubmit();

  const submit = handle(async () => {
    if (!name.trim()) return "Adı yazın";
    if (!joining && !accepted) return "Devam etmek için sözleşmeyi kabul edin";
    const { data, error } = joining
      ? await supabase!.rpc("join_shop", { p_code: code, p_name: name.trim() })
      : await supabase!.from("shops").insert({ name: name.trim(), dpa_version: DPA_VERSION });
    if (error) return error.message;
    if (joining && data === "cok_deneme") return "Çok fazla yanlış deneme. Bir saat sonra tekrar deneyin.";
    if (joining && data !== "ok") return "Davet kodu geçersiz veya süresi dolmuş. Ustadan yeni kod isteyin.";
    onDone();
  });

  return (
    <Screen title={joining ? "Dükkana Katıl" : "Dükkanınızın Adı"}>
      <form onSubmit={submit} className="space-y-4">
        {joining && <input className="field uppercase" required placeholder="Davet kodu" value={code} onChange={(e) => setCode(e.target.value)} />}
        <input className="field" required placeholder={joining ? "Adınız" : "Örn. Ahmet Oto Servis"} value={name} onChange={(e) => setName(e.target.value)} />
        {!joining && (
          <>
            <DpaText />
            <DpaCheckbox checked={accepted} onChange={setAccepted} />
          </>
        )}
        {message && <p role="alert" className="text-red-300">{message}</p>}
        <button className="btn-primary" disabled={busy}>Kaydet ve Başla</button>
      </form>
      <button className={linkClass} onClick={() => setJoining(!joining)}>{joining ? "Yeni dükkan açacağım" : "Çırağım, davet kodum var"}</button>
      <button className={linkClass} onClick={onSignOut}>{cancelLabel}</button>
    </Screen>
  );
}
