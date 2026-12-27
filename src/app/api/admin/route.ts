import { desk } from "@/lib/server/diary";
import { answer } from "@/lib/server/form";
import { fail, foreign, isAdmin, signIn, signOut, tooMany } from "@/lib/server/guard";

export const GET = () => answer(async () => ((await isAdmin()) ? Response.json(await desk(), { headers: { "cache-control": "no-store" } }) : fail(401, "Please sign in again.")));
export const POST = (req: Request) => answer(async () => {
  if (foreign(req)) return fail(403, "Please use the form on the site.");
  if ((await tooMany(req, "door", 8, 15)) || (await tooMany(req, "door", 60, 15, true))) return fail(429, "Too many tries. Wait fifteen minutes and try again.");
  const { password } = (await req.json().catch(() => ({}))) as { password?: unknown };
  const https = (req.headers.get("x-forwarded-proto") ?? new URL(req.url).protocol).startsWith("https");
  return (await signIn(typeof password === "string" ? password : "", https)) ? Response.json({ ok: true }) : fail(401, "That's not the password.");
});
export const DELETE = (req: Request) => answer(async () => {
  if (foreign(req)) return fail(403, "Please use the form on the site.");
  await signOut();
  return Response.json({ ok: true });
});
