"use client";
import { useEffect, useState } from "react";

/** The keys to this visitor's own pages, letters and reviews. They stay in this browser; whoever has them can change or remove the page. */
export type Mine = { kind: "story" | "letter" | "review"; id: string; key: string; owner: string; title: string };
const KEY = "bootey-diary";
export const readMine = (): Mine[] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
const write = (l: Mine[]) => { try { localStorage.setItem(KEY, JSON.stringify(l)); dispatchEvent(new Event(KEY)); return true; } catch { return false; } };
/** False when the browser won't remember it (some private windows). */
export const addMine = (m: Mine) => write([m, ...readMine()]);
export const dropMine = (id: string) => write(readMine().filter((m) => m.id !== id));
export const pathOf = (m: Mine) => (m.kind === "letter" ? `/letters/${m.id}` : `/stories/${m.id}?key=${m.key}`);

export function useMine() {
  const [mine, set] = useState<Mine[]>([]);
  useEffect(() => { const f = () => set(readMine()); f(); addEventListener(KEY, f); addEventListener("storage", f); return () => { removeEventListener(KEY, f); removeEventListener("storage", f); }; }, []);
  return mine;
}

/** Talks to the diary. Always answers: either the data, or a sentence to show. */
export async function ask<T>(url: string, init?: RequestInit): Promise<{ data: T; error?: undefined; status: number } | { data?: undefined; error: string; status: number }> {
  try {
    const r = await fetch(url, init), data = await r.json().catch(() => null);
    return r.ok && data ? { data, status: r.status } : { error: data?.error ?? (r.status === 413 ? "Those photos are too big. Please choose smaller ones." : undefined) ?? "The diary couldn't be reached. Nothing was lost, please try again.", status: r.status };
  } catch { return { error: "You seem to be offline. Nothing was lost, please try again.", status: 0 }; }
}
export const json = (method: string, body?: unknown, owner?: string): RequestInit => ({ method, headers: { ...(body !== undefined && { "content-type": "application/json" }), ...(owner && { "x-owner": owner }) }, body: body === undefined ? undefined : JSON.stringify(body) });
