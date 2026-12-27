/** The admin's own frames and stickers. Their pictures sit in `pieces` inside the data folder. */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { Slot } from "@/lib/layouts";
import type { Kind, Piece } from "@/lib/shop";
import { db, root, token } from "./diary";

const file = (id: string, small = false) => path.join(root(), "pieces", `${id}${small ? "-small" : ""}.webp`);
type Row = Omit<Piece, "made" | "hidden" | "slots"> & { made: number; hidden: number; slots: string };
export const pieces = (): Piece[] => (db().prepare(`SELECT kind, id, made, hidden, name, "group", w, h, slots, rev FROM pieces ORDER BY rowid DESC`).all() as unknown as Row[]).map((r) => ({ ...r, made: !!r.made, hidden: !!r.hidden, slots: JSON.parse(r.slots) }));
const has = (kind: Kind, id: string) => !!db().prepare("SELECT 1 FROM pieces WHERE kind = ? AND id = ? AND made = 1").get(kind, id);

/** `id` replaces the picture of a frame that is already there. Slots come in as parts of the picture's width and height. */
export async function savePiece(p: { kind: Kind; name: string; group: string; slots: Slot[]; id?: string }, input: Buffer) {
  if (p.id && !has(p.kind, p.id)) return null;
  const id = p.id ?? `own-${token(9)}`, img = sharp(input, { limitInputPixels: 60_000_000 }).rotate();
  const { width: iw = 1, height: ih = 1 } = await img.metadata();
  const w = p.kind === "sticker" ? Math.min(iw, 600) : iw / ih > 0.7 ? 1000 : 600, h = Math.max(1, Math.round((w * ih) / iw));
  const big = await img.clone().resize(p.kind === "sticker" ? { width: 600, height: 600, fit: "inside", withoutEnlargement: true } : { width: w === 1000 ? 1500 : 1200, withoutEnlargement: true }).webp({ quality: 88, alphaQuality: 100 }).toBuffer();
  const small = await sharp(big).resize({ height: 420, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  await mkdir(path.join(root(), "pieces"), { recursive: true });
  await Promise.all([writeFile(file(id), big), writeFile(file(id, true), small)]);
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const slots = JSON.stringify(p.slots.map((s) => ({ x: r1(s.x * w), y: r1(s.y * h), w: r1(s.w * w), h: r1(s.h * w), ...(s.r && { r: s.r }) })));
  db().prepare(`INSERT INTO pieces (kind, id, made, hidden, name, "group", w, h, slots, rev) VALUES (?, ?, 1, 0, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (kind, id) DO UPDATE SET name = excluded.name, "group" = excluded."group", w = excluded.w, h = excluded.h, slots = excluded.slots, rev = excluded.rev`).run(p.kind, id, p.name, p.group, w, h, slots, Date.now());
  return id;
}
export function changePiece(kind: Kind, id: string, c: { name?: string; group?: string; hidden?: boolean }) {
  // something that came with the site gets a row the first time it is changed
  if (!has(kind, id)) db().prepare(`INSERT OR IGNORE INTO pieces (kind, id, made, hidden, name, "group", w, h, slots, rev) VALUES (?, ?, 0, 0, '', '', 0, 0, '[]', 0)`).run(kind, id);
  if (c.name !== undefined) db().prepare("UPDATE pieces SET name = ? WHERE kind = ? AND id = ?").run(c.name, kind, id);
  if (c.hidden !== undefined) db().prepare("UPDATE pieces SET hidden = ? WHERE kind = ? AND id = ?").run(c.hidden ? 1 : 0, kind, id);
  if (c.group !== undefined) db().prepare(`UPDATE pieces SET "group" = ? WHERE kind = ? AND id = ? AND made = 1`).run(c.group, kind, id);
}
export const isMade = has;
export async function removePiece(kind: Kind, id: string) {
  if (!has(kind, id)) return false;
  db().prepare("DELETE FROM pieces WHERE kind = ? AND id = ?").run(kind, id);
  await Promise.all([rm(file(id), { force: true }), rm(file(id, true), { force: true })]);
  return true;
}
export const pieceFile = (id: string, small: boolean) => (/^own-[\w-]{12}$/.test(id) ? readFile(file(id, small)).catch(() => null) : null);
