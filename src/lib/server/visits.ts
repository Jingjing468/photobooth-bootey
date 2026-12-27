/** Counts people, not who they are: one row for each browser and day, under a scrambled random number. No names, addresses or photos. */
import { createHmac } from "node:crypto";
import type { Count, Visits } from "@/lib/visits";
import { db, secret } from "./diary";

const table = () => {
  const d = db();
  d.exec("CREATE TABLE IF NOT EXISTS visits (day TEXT NOT NULL, who TEXT NOT NULL, last INTEGER NOT NULL, shoots INTEGER NOT NULL DEFAULT 0, kept INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, who)) WITHOUT ROWID");
  return d;
};
/** Days turn over at midnight in Phnom Penh, wherever the server is. */
const day = (ago = 0) => new Date(Date.now() + 7 * 3_600_000 - ago * 86_400_000).toISOString().slice(0, 10);
const scramble = (id: string) => createHmac("sha256", secret()).update(id).digest("base64url").slice(0, 22);

export function countVisit(id: string, what: "here" | "shoot" | "keep") {
  const shoots = what === "shoot" ? 1 : 0, kept = what === "keep" ? 1 : 0;
  table().prepare("INSERT INTO visits (day, who, last, shoots, kept) VALUES (?, ?, ?, ?, ?) ON CONFLICT (day, who) DO UPDATE SET last = excluded.last, shoots = shoots + excluded.shoots, kept = kept + excluded.kept")
    .run(day(), scramble(id), Date.now(), shoots, kept);
}
/** The admin's own browser is taken out again. */
export const forgetVisits = (id: string) => { table().prepare("DELETE FROM visits WHERE who = ?").run(scramble(id)); };

export function visits(): Visits {
  const d = table();
  const since = (from: string) => ({ ...(d.prepare("SELECT count(DISTINCT who) people, count(DISTINCT CASE WHEN shoots > 0 THEN who END) players, coalesce(sum(shoots), 0) shoots, coalesce(sum(kept), 0) kept FROM visits WHERE day >= ?").get(from) as unknown as Count) });
  const rows = new Map((d.prepare("SELECT day, count(*) people, sum(shoots > 0) players FROM visits WHERE day >= ? GROUP BY day").all(day(13)) as { day: string; people: number; players: number }[]).map((r) => [r.day, r]));
  return {
    now: (d.prepare("SELECT count(DISTINCT who) n FROM visits WHERE last > ?").get(Date.now() - 5 * 60_000) as { n: number }).n,
    today: since(day()), week: since(day(6)), month: since(day(29)), all: since(""),
    days: Array.from({ length: 14 }, (_, i) => { const at = day(13 - i), r = rows.get(at); return { day: at, people: r?.people ?? 0, players: r?.players ?? 0 }; }),
  };
}
