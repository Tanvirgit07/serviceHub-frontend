"use client";

import { useCallback, useEffect, useState } from "react";
import { readStorage, writeStorage } from "@/data/customerData";

/** "Today" used by provider dummy data (orders in ordersData are dated Sep–Oct 2026). */
export const REF_DATE = "2026-10-10";

export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((new Date(`${b}T12:00:00Z`).getTime() - new Date(`${a}T12:00:00Z`).getTime()) / 86400000);
}

export const monthKey = (iso: string) => iso.slice(0, 7);
export const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const monthLabel = (key: string) => MONTH_NAMES[Number(key.slice(5, 7)) - 1];

/** last `n` month keys ending with REF_DATE's month */
export function lastMonths(n: number): string[] {
  const out: string[] = [];
  let y = Number(REF_DATE.slice(0, 4));
  let m = Number(REF_DATE.slice(5, 7));
  for (let i = 0; i < n; i++) {
    out.unshift(`${y}-${String(m).padStart(2, "0")}`);
    m -= 1;
    if (m === 0) { m = 12; y -= 1; }
  }
  return out;
}

const EVT = "servicehub-provider-store";

/** Tiny localStorage-backed store hook that stays in sync across components on a page. */
export function useLocalStore<T>(key: string, seed: T): [T, (next: T | ((prev: T) => T)) => void, boolean] {
  const [value, setValue] = useState<T>(seed);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setValue(readStorage<T>(key, seed));
    setReady(true);
    const handler = (e: Event) => {
      if ((e as CustomEvent).detail === key) setValue(readStorage<T>(key, seed));
    };
    window.addEventListener(EVT, handler);
    return () => window.removeEventListener(EVT, handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = readStorage<T>(key, seed);
      const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      writeStorage(key, resolved);
      setValue(resolved);
      window.dispatchEvent(new CustomEvent(EVT, { detail: key }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key]
  );

  return [value, update, ready];
}
