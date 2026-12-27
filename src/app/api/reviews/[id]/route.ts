import { removeReview } from "@/lib/server/diary";
import { answer } from "@/lib/server/form";
import { fail, foreign } from "@/lib/server/guard";

export const DELETE = (req: Request, { params }: { params: Promise<{ id: string }> }) => answer(async () => {
  if (foreign(req)) return fail(403, "Please use the form on the site.");
  return (await removeReview((await params).id, req.headers.get("x-owner") ?? "")) ? Response.json({ ok: true }) : fail(404, "That review isn't here any more.");
});
