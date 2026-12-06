"use client";

import { useSyncExternalStore } from "react";

/**
 * Alttaki sekmelere her dokunuşta artar. Sekmeler arası geçişte sayfalar bellekte
 * saklandığı için, bu sayıyı `key` olarak kullanan sayfa baştan açılır (ana liste görünür).
 */
let count = 0;
const listeners = new Set<() => void>();

export function resetTabs() {
  count++;
  listeners.forEach((notify) => notify());
}

export function useTabResetKey() {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => void listeners.delete(notify);
    },
    () => count,
    () => 0,
  );
}
