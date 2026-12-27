import { removeLetter } from "@/lib/server/diary";
import { answer } from "@/lib/server/form";
import { fail, foreign } from "@/lib/server/guard";

export const DELETE = (req: Request, { params }: { params: Promise<{ token: string }> }) => answer(async () => {
  if (foreign(req)) return fail(403, "Please use the form on the site.");
  return (await removeLetter((await params).token, req.headers.get("x-owner") ?? "")) ? Response.json({ ok: true }) : fail(404, "That letter isn't here any more.");
});
