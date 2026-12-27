import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { one, secret, together } from "./db";
import { same } from "./diary";

export const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Changes are only accepted from the site's own pages. */
export function foreign(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).host !== (req.headers.get("x-forwarded-host") ?? req.headers.get("host")); } catch { return true; }
}

/** Who is asking, scrambled: the address itself is never kept. */
const from = async (req: Request) => createHmac("sha256", await secret()).update(req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "here").digest("base64url").slice(0, 22);
/** True when this visitor has done `what` more than `max` times in the last `minutes`. Kept in the database, because online many copies of the site run side by side. */
export async function tooMany(req: Request, what: string, max: number, minutes: number, everybody = false) {
  const who = `${what}:${everybody ? "all" : await from(req)}`, now = Date.now();
  const { n } = (await one<{ n: number }>("SELECT count(*) n FROM tries WHERE who = ? AND at > ?", [who, now - minutes * 60_000]))!;
  if (n >= max) return true;
  await together([{ sql: "INSERT INTO tries VALUES (?, ?)", args: [who, now] }, { sql: "DELETE FROM tries WHERE at < ?", args: [now - 86_400_000] }]);
  return false;
}
const seen = new Map<string, number[]>();
/** The same, only roughly and without the database: for things that happen on every page. */
export function hurried(req: Request, max: number, minutes: number) {
  const who = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "here", now = Date.now();
  const recent = (seen.get(who) ?? []).filter((t) => now - t < minutes * 60_000);
  if (seen.size > 5000) seen.clear();
  seen.set(who, [...recent, now]);
  return recent.length >= max;
}

const COOKIE = "bootey-admin", DAY = 86_400;
const password = () => process.env.ADMIN_PASSWORD ?? "";
const sign = async (until: string) => createHmac("sha256", (await secret()) + password()).update(until).digest("base64url");
export const adminReady = () => password().length >= 8;
export async function isAdmin() {
  const [until, mark] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return adminReady() && !!mark && Number(until) > Date.now() && same(mark, await sign(until));
}
export async function signIn(given: string, https: boolean) {
  if (!adminReady() || !same(given, password())) return false;
  const until = String(Date.now() + DAY * 7000);
  (await cookies()).set(COOKIE, `${until}.${await sign(until)}`, { httpOnly: true, sameSite: "strict", secure: https, path: "/", maxAge: DAY * 7 });
  return true;
}
export async function signOut() { (await cookies()).delete(COOKIE); }
