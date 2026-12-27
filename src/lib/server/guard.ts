import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { same, secret } from "./diary";

export const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Changes are only accepted from the site's own pages. */
export function foreign(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).host !== (req.headers.get("x-forwarded-host") ?? req.headers.get("host")); } catch { return true; }
}

const seen = new Map<string, number[]>();
/** True when this visitor has done `what` more than `max` times in the last `minutes`. */
export function tooMany(req: Request, what: string, max: number, minutes: number, everybody = false) {
  const who = `${what}:${everybody ? "all" : req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "here"}`, now = Date.now();
  const recent = (seen.get(who) ?? []).filter((t) => now - t < minutes * 60_000);
  if (seen.size > 5000) seen.clear();
  seen.set(who, [...recent, now]);
  return recent.length >= max;
}

const COOKIE = "bootey-admin", DAY = 86_400;
const password = () => process.env.ADMIN_PASSWORD ?? "";
const sign = (until: string) => createHmac("sha256", secret() + password()).update(until).digest("base64url");
export const adminReady = () => password().length >= 8;
export async function isAdmin() {
  const [until, mark] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return adminReady() && !!mark && Number(until) > Date.now() && same(mark, sign(until));
}
export async function signIn(given: string, https: boolean) {
  if (!adminReady() || !same(given, password())) return false;
  const until = String(Date.now() + DAY * 7000);
  (await cookies()).set(COOKIE, `${until}.${sign(until)}`, { httpOnly: true, sameSite: "strict", secure: https, path: "/", maxAge: DAY * 7 });
  return true;
}
export async function signOut() { (await cookies()).delete(COOKIE); }
