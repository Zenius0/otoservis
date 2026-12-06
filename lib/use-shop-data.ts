"use client";

import { useCallback, useEffect, useState } from "react";
import { storage } from "./storage";

type Data = Awaited<ReturnType<typeof storage.load>>;

export function useShopData() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(
    () =>
      storage.load().then(
        (next) => {
          setData(next);
          setError(null);
        },
        (e: unknown) => setError(e instanceof Error ? e.message : String(e)),
      ),
    [],
  );

  useEffect(() => {
    void reload();
    // İnternet gelince bekleyen kayıtlar gönderilsin.
    window.addEventListener("online", reload);
    window.addEventListener("offline", reload);
    return () => {
      window.removeEventListener("online", reload);
      window.removeEventListener("offline", reload);
    };
  }, [reload]);

  return { data, error, reload };
}
