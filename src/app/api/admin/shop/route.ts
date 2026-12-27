import type { Slot } from "@/lib/layouts";
import { answer, readForm, Refused, words } from "@/lib/server/form";
import { fail, foreign, isAdmin } from "@/lib/server/guard";
import { pieces, savePiece } from "@/lib/server/shop";
import { isGroup, PIECE, type Kind } from "@/lib/shop";

export const GET = () => answer(async () => ((await isAdmin()) ? Response.json({ pieces: await pieces() }, { headers: { "cache-control": "no-store" } }) : fail(401, "Please sign in again.")));

/** Windows arrive as fractions of the picture, so they fit whatever size it is saved at. */
function slotsOf(v: FormDataEntryValue | null): Slot[] {
  let list: unknown;
  try { list = JSON.parse(String(v)); } catch { list = null; }
  const ok = Array.isArray(list) && list.length > 0 && list.length <= PIECE.slots && list.every((s) => s && [s.x, s.y, s.w, s.h, s.r ?? 0].every((n) => typeof n === "number" && Number.isFinite(n)) && s.w > 0.01 && s.h > 0.01 && s.w < 6 && s.h < 6 && Math.abs(s.x) < 2 && Math.abs(s.y) < 2 && Math.abs(s.r ?? 0) <= 90);
  if (!ok) throw new Refused(422, "The frame needs at least one photo window.");
  return (list as Slot[]).map(({ x, y, w, h, r }) => ({ x, y, w, h, ...(r && { r }) }));
}
export const POST = (req: Request) => answer(async () => {
  if (foreign(req) || !(await isAdmin())) return fail(401, "Please sign in again.");
  const form = await readForm(req), kind = String(form.get("kind")) as Kind, group = String(form.get("group")), name = words(form, "name", PIECE.name), photo = form.get("photo"), id = form.get("id");
  if ((kind !== "frame" && kind !== "sticker") || !isGroup(kind, group)) throw new Refused(422, "Something was missing. Please try again.");
  if (!name) throw new Refused(422, "Please give it a name.");
  if (!(photo instanceof File) || !photo.size) throw new Refused(422, "Please choose a picture.");
  if (photo.size > PIECE.bytes) throw new Refused(413, "That picture is too big. Please choose a smaller one.");
  const slots = kind === "frame" ? slotsOf(form.get("slots")) : [];
  const saved = await savePiece({ kind, name, group, slots, ...(typeof id === "string" && id && { id }) }, Buffer.from(await photo.arrayBuffer())).catch((e: Error) => {
    if (/input|format|corrupt|pixel/i.test(e.message)) throw new Refused(422, "One of those files couldn't be opened as a photo. Try a JPG or PNG."); throw e;
  });
  return saved ? Response.json({ id: saved }, { status: 201 }) : fail(404, "That one isn't here any more.");
});
