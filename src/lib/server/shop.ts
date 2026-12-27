/** The admin's own frames and stickers. Their pictures are in the database too, as `<id>` and `<id>-small`. */
import sharp from "sharp";
import type { Slot } from "@/lib/layouts";
import type { Kind, Piece } from "@/lib/shop";
import { all, keepPicture, one, picture, run, together, token } from "./db";

type Row = Omit<Piece, "made" | "hidden" | "slots"> & { made: number; hidden: number; slots: string };
export const pieces = async (): Promise<Piece[]> => (await all<Row>(`SELECT kind, id, made, hidden, name, "group", w, h, slots, rev FROM pieces ORDER BY rowid DESC`)).map((r) => ({ ...r, made: !!r.made, hidden: !!r.hidden, slots: JSON.parse(r.slots) }));
/** For the photobooth itself: when the database is away, people still get every frame that comes with the site. */
export const piecesOrNone = () => pieces().catch((e): Piece[] => { console.error(e); return []; });
const has = async (kind: Kind, id: string) => !!(await one("SELECT 1 FROM pieces WHERE kind = ? AND id = ? AND made = 1", [kind, id]));

/** `id` replaces the picture of a frame that is already there. Slots come in as parts of the picture's width and height. */
export async function savePiece(p: { kind: Kind; name: string; group: string; slots: Slot[]; id?: string }, input: Buffer) {
  if (p.id && !(await has(p.kind, p.id))) return null;
  const id = p.id ?? `own-${token(9)}`, img = sharp(input, { limitInputPixels: 60_000_000 }).rotate();
  const { width: iw = 1, height: ih = 1 } = await img.metadata();
  const w = p.kind === "sticker" ? Math.min(iw, 600) : iw / ih > 0.7 ? 1000 : 600, h = Math.max(1, Math.round((w * ih) / iw));
  const big = await img.clone().resize(p.kind === "sticker" ? { width: 600, height: 600, fit: "inside", withoutEnlargement: true } : { width: w === 1000 ? 1500 : 1200, withoutEnlargement: true }).webp({ quality: 88, alphaQuality: 100 }).toBuffer();
  const small = await sharp(big).resize({ height: 420, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  await keepPicture(id, big); await keepPicture(`${id}-small`, small);
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const slots = JSON.stringify(p.slots.map((s) => ({ x: r1(s.x * w), y: r1(s.y * h), w: r1(s.w * w), h: r1(s.h * w), ...(s.r && { r: s.r }) })));
  await run(`INSERT INTO pieces (kind, id, made, hidden, name, "group", w, h, slots, rev) VALUES (?, ?, 1, 0, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (kind, id) DO UPDATE SET name = excluded.name, "group" = excluded."group", w = excluded.w, h = excluded.h, slots = excluded.slots, rev = excluded.rev`, [p.kind, id, p.name, p.group, w, h, slots, Date.now()]);
  return id;
}
export async function changePiece(kind: Kind, id: string, c: { name?: string; group?: string; hidden?: boolean }) {
  // something that came with the site gets a row the first time it is changed
  if (!(await has(kind, id))) await run(`INSERT OR IGNORE INTO pieces (kind, id, made, hidden, name, "group", w, h, slots, rev) VALUES (?, ?, 0, 0, '', '', 0, 0, '[]', 0)`, [kind, id]);
  if (c.name !== undefined) await run("UPDATE pieces SET name = ? WHERE kind = ? AND id = ?", [c.name, kind, id]);
  if (c.hidden !== undefined) await run("UPDATE pieces SET hidden = ? WHERE kind = ? AND id = ?", [c.hidden ? 1 : 0, kind, id]);
  if (c.group !== undefined) await run(`UPDATE pieces SET "group" = ? WHERE kind = ? AND id = ? AND made = 1`, [c.group, kind, id]);
}
export const isMade = has;
export async function removePiece(kind: Kind, id: string) {
  if (!(await has(kind, id))) return false;
  await together([{ sql: "DELETE FROM pieces WHERE kind = ? AND id = ?", args: [kind, id] }, { sql: "DELETE FROM pictures WHERE id IN (?, ?)", args: [id, `${id}-small`] }]);
  return true;
}
export const pieceFile = async (id: string, small: boolean) => (/^own-[\w-]{12}$/.test(id) ? picture(small ? `${id}-small` : id) : null);
