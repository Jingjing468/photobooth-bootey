import { answer } from "@/lib/server/form";
import { fail, foreign, hurried, isAdmin } from "@/lib/server/guard";
import { countVisit, forgetVisits } from "@/lib/server/visits";

const ROBOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|curl|python/i;
export const POST = (req: Request) => answer(async () => {
  if (foreign(req)) return fail(403, "Please use the form on the site.");
  const { id, what } = ((await req.json().catch(() => null)) ?? {}) as { id?: unknown; what?: unknown };
  if (typeof id !== "string" || !/^[\d-]{10,60}$/.test(id)) return fail(400, "Something was missing. Please try again.");
  if (what === "mine") {
    if (!(await isAdmin())) return fail(401, "Please sign in again.");
    await forgetVisits(id);
  } else if (what === "here" || what === "shoot" || what === "keep") {
    // friends at a party share one address, so this is generous
    if (hurried(req, 600, 10)) return fail(429, "Too many tries. Wait fifteen minutes and try again.");
    if (!ROBOT.test(req.headers.get("user-agent") ?? "bot")) await countVisit(id, what);
  } else return fail(400, "Something was missing. Please try again.");
  return Response.json({ ok: true });
});
