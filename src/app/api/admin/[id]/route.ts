import { isPrivate, moderate, removeStory } from "@/lib/server/diary";
import { answer } from "@/lib/server/form";
import { fail, foreign, isAdmin } from "@/lib/server/guard";

type Ctx = { params: Promise<{ id: string }> };
const ACTIONS = ["publish", "decline", "feature", "unfeature"] as const;

export const POST = (req: Request, { params }: Ctx) => answer(async () => {
  if (foreign(req) || !(await isAdmin())) return fail(401, "Please sign in again.");
  const { action } = (await req.json().catch(() => ({}))) as { action?: (typeof ACTIONS)[number] };
  if (!action || !ACTIONS.includes(action)) return fail(422, "Something was missing. Please try again.");
  return (await moderate((await params).id, action)) ? Response.json({ ok: true }) : fail(409, "This page has changed since you opened it. The list is fresh now.");
});
export const DELETE = (req: Request, { params }: Ctx) => answer(async () => {
  if (foreign(req) || !(await isAdmin())) return fail(401, "Please sign in again.");
  const { id } = await params;
  if (await isPrivate(id)) return fail(409, "This page has changed since you opened it. The list is fresh now.");
  await removeStory(id);
  return Response.json({ ok: true });
});
