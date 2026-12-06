"use client";

import { MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";

export const choiceClass = (selected: boolean) =>
  `min-h-16 cursor-pointer rounded-xl border-2 px-2 text-base font-bold active:scale-[0.97] ${
    selected ? "border-accent bg-accent text-ink" : "border-line bg-panel text-white"
  }`;

export function Choices<T extends string>({ label, options, value, onChange, columns = 2 }: {
  label: string; options: { value: T; label: string }[]; value: T | null;
  onChange: (value: T) => void; columns?: 2 | 3;
}) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className={`grid gap-3 ${columns === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={value === o.value}
            onClick={() => onChange(o.value)} className={choiceClass(value === o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input className="field" autoComplete="off" {...props} />
    </label>
  );
}

export function WhatsAppButton({ href, children, small }: { href: string; children: React.ReactNode; small?: boolean }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
      className={`flex items-center justify-center gap-3 rounded-2xl bg-whatsapp px-3 text-center font-extrabold text-ink active:scale-[0.98] ${small ? "min-h-14 text-lg" : "min-h-20 text-xl"}`}>
      <MessageCircle size={small ? 24 : 32} strokeWidth={2.5} className="shrink-0" />
      {children}
    </a>
  );
}

/** Yanlışlıkla basmaya karşı: ikinci dokunuşta çalışır. */
export function ConfirmButton({ onConfirm, children, confirmText = "Emin misiniz? Tekrar basın" }: {
  onConfirm: () => void; children: React.ReactNode; confirmText?: string;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(timer);
  }, [armed]);
  return (
    <button type="button" onClick={() => { if (armed) onConfirm(); setArmed(!armed); }}
      className={`flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-red-500 px-3 text-lg font-bold ${armed ? "bg-red-600 text-white" : "text-red-300"}`}>
      {armed ? confirmText : children}
    </button>
  );
}

export const secondaryClass =
  "flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-line px-3 text-center text-lg font-bold";

export type Notice = { ok: boolean; text: string };

export function Toast({ notice, onDone }: { notice: Notice | null; onDone: () => void }) {
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(onDone, 4000);
    return () => clearTimeout(timer);
  }, [notice, onDone]);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-30 mx-auto max-w-md px-4">
      {notice && (
        <div className={`rounded-2xl p-4 text-center text-lg font-extrabold shadow-xl ${notice.ok ? "bg-whatsapp text-ink" : "bg-red-600 text-white"}`}>
          {notice.text}
        </div>
      )}
    </div>
  );
}

/** Bir işlemi çalıştırır; sonucu bildirim olarak gösterir. */
export function useAction() {
  const [notice, setNotice] = useState<Notice | null>(null);
  const [clear] = useState(() => () => setNotice(null));
  async function run(action: () => Promise<unknown>, success?: string): Promise<boolean> {
    try {
      await action();
      if (success) setNotice({ ok: true, text: success });
      return true;
    } catch (e) {
      setNotice({ ok: false, text: e instanceof Error ? e.message : String(e) });
      return false;
    }
  }
  return { run, setNotice, toast: <Toast notice={notice} onDone={clear} /> };
}
