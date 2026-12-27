import { judgeReview, removeReview } from "@/lib/server/diary";
import { answer } from "@/lib/server/form";
import { fail, foreign, isAdmin } from "@/lib/server/guard";

type Ctx = { params: Promise<{ id: string }> };
export const POST = (req: Request, { params }: Ctx) => answer(async () => {
  if (foreign(req) || !(await isAdmin())) return fail(401, "Please sign in again.");
  const { action } = (await req.json().catch(() => ({}))) as { action?: unknown };
  if (action !== "publish" && action !== "decline") return fail(422, "Something was missing. Please try again.");
  return (await judgeReview((await params).id, action)) ? Response.json({ ok: true }) : fail(404, "That review isn't here any more.");
});
export const DELETE = (req: Request, { params }: Ctx) => answer(async () => {
  if (foreign(req) || !(await isAdmin())) return fail(401, "Please sign in again.");
  return (await removeReview((await params).id)) ? Response.json({ ok: true }) : fail(404, "That review isn't here any more.");
});
