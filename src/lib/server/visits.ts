/** Counts people, not who they are: one row for each browser and day, under a scrambled random number. No names, addresses or photos. */
import { createHmac } from "node:crypto";
import type { Count, Visits } from "@/lib/visits";
import { all, one, run, secret } from "./db";

/** Days turn over at midnight in Phnom Penh, wherever the server is. */
const day = (ago = 0) => new Date(Date.now() + 7 * 3_600_000 - ago * 86_400_000).toISOString().slice(0, 10);
const scramble = async (id: string) => createHmac("sha256", await secret()).update(id).digest("base64url").slice(0, 22);

export async function countVisit(id: string, what: "here" | "shoot" | "keep") {
  const shoots = what === "shoot" ? 1 : 0, kept = what === "keep" ? 1 : 0;
  await run("INSERT INTO visits (day, who, last, shoots, kept) VALUES (?, ?, ?, ?, ?) ON CONFLICT (day, who) DO UPDATE SET last = excluded.last, shoots = shoots + excluded.shoots, kept = kept + excluded.kept",
    [day(), await scramble(id), Date.now(), shoots, kept]);
}
/** The admin's own browser is taken out again. */
export const forgetVisits = async (id: string) => { await run("DELETE FROM visits WHERE who = ?", [await scramble(id)]); };

export async function visits(): Promise<Visits> {
  const since = async (from: string) => (await one<Count>("SELECT count(DISTINCT who) people, count(DISTINCT CASE WHEN shoots > 0 THEN who END) players, coalesce(sum(shoots), 0) shoots, coalesce(sum(kept), 0) kept FROM visits WHERE day >= ?", [from]))!;
  const [now, today, week, month, ever, list] = await Promise.all([
    one<{ n: number }>("SELECT count(DISTINCT who) n FROM visits WHERE day >= ? AND last > ?", [day(1), Date.now() - 5 * 60_000]), since(day()), since(day(6)), since(day(29)), since(""),
    all<{ day: string; people: number; players: number }>("SELECT day, count(*) people, sum(shoots > 0) players FROM visits WHERE day >= ? GROUP BY day", [day(13)]),
  ]);
  const rows = new Map(list.map((r) => [r.day, r]));
  return {
    now: now!.n, today, week, month, all: ever,
    days: Array.from({ length: 14 }, (_, i) => { const at = day(13 - i), r = rows.get(at); return { day: at, people: r?.people ?? 0, players: r?.players ?? 0 }; }),
  };
}
