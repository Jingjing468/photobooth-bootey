"use client";
import { useCallback, useSyncExternalStore } from "react";
import { km } from "@/content/km";

export type Lang = "en" | "km";
const KEY = "bootey-lang";
const listeners = new Set<() => void>();
let current: Lang | undefined;

const read = (): Lang => {
  if (!current) { try { current = localStorage.getItem(KEY) === "km" ? "km" : "en"; } catch { current = "en"; } }
  return current;
};
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export function setLang(l: Lang) {
  current = l;
  try { localStorage.setItem(KEY, l); } catch { /* private window: the choice lasts until the page is closed */ }
  listeners.forEach((f) => f());
}

/** `t` takes the English words and gives them back in the chosen language. Khmer lives in src/content/km.ts. */
export function useLang() {
  const lang = useSyncExternalStore(subscribe, read, () => "en" as const);
  const t = useCallback((text: string, vars: Record<string, string | number> = {}) =>
    Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), (lang === "km" && km[text]) || text), [lang]);
  return { lang, t };
}
export const T = ({ children }: { children: string }) => useLang().t(children);
