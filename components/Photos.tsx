"use client";

import { Camera, X } from "lucide-react";
import { useEffect, useState } from "react";
import { newId } from "@/lib/format";
import { compressImage } from "@/lib/photos";
import { storage } from "@/lib/storage";

function Photo({ id }: { id: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    let current: string | null = null;
    storage.photoUrl(id).then((u) => {
      current = u;
      if (alive) setUrl(u);
    }, () => {});
    return () => {
      alive = false;
      if (current?.startsWith("blob:")) URL.revokeObjectURL(current);
    };
  }, [id]);
  if (!url) return <div className="flex aspect-square items-center justify-center rounded-xl bg-line text-sm">Fotoğraf</div>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {/* eslint-disable-next-line @next/next/no-img-element -- yerel blob veya süreli imzalı adres */}
      <img src={url} alt="Araç fotoğrafı" className="aspect-square w-full rounded-xl object-cover" />
    </a>
  );
}

export function PhotoGrid({ ids, onRemove }: { ids: string[]; onRemove?: (id: string) => void }) {
  if (!ids.length) return null;
  return (
    <div className="grid grid-cols-3 gap-2">
      {ids.map((id) => (
        <div key={id} className="relative">
          <Photo id={id} />
          {onRemove && (
            <button type="button" aria-label="Fotoğrafı kaldır" onClick={() => onRemove(id)}
              className="absolute right-1 top-1 flex size-11 items-center justify-center rounded-full bg-red-600">
              <X size={24} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export function PhotoPicker({ ids, onChange, onError }: {
  ids: string[]; onChange: (update: (ids: string[]) => string[]) => void; onError: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);

  async function add(files: File[]) {
    setBusy(true);
    try {
      for (const file of files) {
        const id = newId();
        await storage.addPhoto(id, await compressImage(file));
        onChange((list) => [...list, id]);
      }
    } catch (e) {
      onError(`Fotoğraf eklenemedi: ${e instanceof Error ? e.message : e}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <span className="label">Fotoğraf</span>
      <PhotoGrid ids={ids} onRemove={(id) => onChange((list) => list.filter((x) => x !== id))} />
      <label className="flex min-h-16 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line text-lg font-bold">
        <Camera size={26} /> {busy ? "Ekleniyor…" : "Fotoğraf Ekle"}
        <input type="file" accept="image/*" multiple className="sr-only" disabled={busy}
          onChange={(e) => { void add([...(e.target.files ?? [])]); e.target.value = ""; }} />
      </label>
    </div>
  );
}
