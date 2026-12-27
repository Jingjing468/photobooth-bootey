import { answer } from "@/lib/server/form";
import { fail, foreign, isAdmin } from "@/lib/server/guard";
import { changePiece, isMade, removePiece } from "@/lib/server/shop";
import { isGroup, isOurs, PIECE, type Kind } from "@/lib/shop";

type Ctx = { params: Promise<{ id: string }> };
const kindOf = (req: Request): Kind => (new URL(req.url).searchParams.get("kind") === "sticker" ? "sticker" : "frame");

export const PATCH = (req: Request, { params }: Ctx) => answer(async () => {
  if (foreign(req) || !(await isAdmin())) return fail(401, "Please sign in again.");
  const { id } = await params, kind = kindOf(req), made = await isMade(kind, id);
  if (!made && !isOurs(kind, id)) return fail(404, "That one isn't here any more.");
  const b = (await req.json().catch(() => ({}))) as { name?: unknown; group?: unknown; hidden?: unknown };
  const name = typeof b.name === "string" ? b.name.replace(/\s+/g, " ").trim().slice(0, PIECE.name) : undefined;
  // an empty name puts back the one it came with
  if (name === "" && made) return fail(422, "Please give it a name.");
  if (b.group !== undefined && !(typeof b.group === "string" && isGroup(kind, b.group))) return fail(422, "Something was missing. Please try again.");
  await changePiece(kind, id, { name, group: b.group as string | undefined, hidden: typeof b.hidden === "boolean" ? b.hidden : undefined });
  return Response.json({ ok: true });
});
export const DELETE = (req: Request, { params }: Ctx) => answer(async () => {
  if (foreign(req) || !(await isAdmin())) return fail(401, "Please sign in again.");
  return (await removePiece(kindOf(req), (await params).id)) ? Response.json({ ok: true }) : fail(404, "That one isn't here any more.");
});
