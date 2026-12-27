import { ownStory, removeStory, setShared } from "@/lib/server/diary";
import { answer } from "@/lib/server/form";
import { fail, foreign } from "@/lib/server/guard";

/** Only the browser that wrote a page holds its owner key, sent in a header so it never ends up in a link. */
type Ctx = { params: Promise<{ id: string }> };
const mine = async (req: Request, { params }: Ctx) => ownStory((await params).id, req.headers.get("x-owner") ?? "");
const gone = () => fail(404, "That page isn't in the diary any more.");

export const GET = (req: Request, ctx: Ctx) => answer(async () => {
  const s = await mine(req, ctx);
  return s ? Response.json({ status: s.status, title: s.title }, { headers: { "cache-control": "no-store" } }) : gone();
});
export const PATCH = (req: Request, ctx: Ctx) => answer(async () => {
  if (foreign(req)) return fail(403, "Please use the form on the site.");
  const s = await mine(req, ctx);
  if (!s) return gone();
  const { share, agreed } = (await req.json().catch(() => ({}))) as { share?: unknown; agreed?: unknown };
  if (typeof share !== "boolean" || (share && agreed !== true)) return fail(422, "Please check that everybody in the photos is happy to be shown.");
  await setShared(s.id, share);
  return Response.json({ status: (await ownStory(s.id, req.headers.get("x-owner") ?? ""))?.status });
});
export const DELETE = (req: Request, ctx: Ctx) => answer(async () => {
  if (foreign(req)) return fail(403, "Please use the form on the site.");
  const s = await mine(req, ctx);
  if (!s) return gone();
  await removeStory(s.id);
  return Response.json({ ok: true });
});
