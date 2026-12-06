export function LoadState({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  if (!error) return <p className="py-10 text-center text-lg text-slate-300">Yükleniyor…</p>;
  return (
    <div role="alert" className="card space-y-3">
      <p className="font-bold text-red-300">Veriler alınamadı: {error}</p>
      <button className="btn-primary" onClick={onRetry}>Tekrar Dene</button>
    </div>
  );
}

export function SyncBanner({ data }: { data: { pending: number; offline: boolean; syncError: string | null } }) {
  if (!data.offline && !data.pending && !data.syncError) return null;
  return (
    <p role="status" className="rounded-xl border-2 border-amber-300 p-3 font-bold text-amber-300">
      {data.offline ? "İnternet yok. " : ""}
      {data.pending ? `${data.pending} kayıt gönderilmeyi bekliyor.` : data.offline ? "Son alınan veriler gösteriliyor." : ""}
      {data.syncError ? ` Gönderim hatası: ${data.syncError}` : ""}
    </p>
  );
}
