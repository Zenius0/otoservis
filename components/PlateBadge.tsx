export function PlateBadge({ plate }: { plate: string }) {
  return (
    <span className="inline-flex overflow-hidden rounded-md border-2 border-slate-900 bg-white">
      <span aria-hidden className="flex items-end bg-[#003399] px-1 pb-0.5 text-[10px] font-bold text-white">TR</span>
      <span className="whitespace-nowrap px-2 py-1 font-mono text-xl font-black text-black">{plate}</span>
    </span>
  );
}
