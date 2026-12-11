import { DPA_PARAGRAPHS, DPA_TITLE } from "@/lib/dpa";

/** Sözleşme metni; açılır kapanır, böylece kayıt ekranını uzatmaz. */
export function DpaText() {
  return (
    <details className="card">
      <summary className="min-h-12 cursor-pointer font-bold underline">{DPA_TITLE}ni oku</summary>
      <div className="mt-3 space-y-3 text-sm text-slate-200">
        {DPA_PARAGRAPHS.map((p) => <p key={p}>{p}</p>)}
      </div>
    </details>
  );
}

export function DpaCheckbox({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-start gap-3 font-semibold">
      <input type="checkbox" className="mt-1 size-6 shrink-0 accent-orange-500" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>Veri işleme sözleşmesini okudum ve dükkan adına kabul ediyorum.</span>
    </label>
  );
}
