import { formatPlate } from "@/lib/format";

type Props = {
  value: string;
  onChange: (plate: string) => void;
  label: string;
  placeholder?: string;
  format?: (input: string) => string;
};

export function PlateInput({ value, onChange, label, placeholder = "06 ABC 123", format = formatPlate }: Props) {
  return (
    <div className="flex h-20 overflow-hidden rounded-xl border-4 border-slate-900 bg-white ring-2 ring-slate-300 focus-within:ring-4 focus-within:ring-accent">
      <span aria-hidden className="flex w-12 shrink-0 items-end justify-center bg-[#003399] pb-2 text-lg font-extrabold text-white">
        TR
      </span>
      <input
        aria-label={label}
        value={value}
        onChange={(e) => onChange(format(e.target.value))}
        placeholder={placeholder}
        autoCapitalize="characters"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        className="w-full min-w-0 bg-transparent text-center font-mono text-4xl font-black tracking-wide text-black outline-none placeholder:text-slate-300"
      />
    </div>
  );
}
