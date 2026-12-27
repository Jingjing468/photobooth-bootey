/** What the photobooth offers: the frames and stickers that come with the site, plus whatever the admin added, renamed or hid. */
import { FRAMES, KHMER, LAYOUTS, MORE, PLAIN, THEMES, type Layout, type Slot } from "./layouts";
import { GROUPS, stickerById, STICKERS, type Sticker, type StickerGroup } from "./stickers";

export type Kind = "frame" | "sticker";
export type Tab = "frames" | "khmer";
/** One row the admin made. `made` is false when it only renames or hides something that came with the site. */
export type Piece = { kind: Kind; id: string; made: boolean; hidden: boolean; name: string; group: string; w: number; h: number; slots: Slot[]; rev: number };
export const PIECE = { name: 40, bytes: 15 * 1024 * 1024, slots: 12 };

export const pieceUrl = (p: Piece, small = false) => `/api/pieces/${p.id}?v=${p.rev}${small ? "&small=1" : ""}`;
const asLayout = (p: Piece): Layout => ({ id: p.id, name: p.name, w: p.w, h: p.h, footer: p.h, scale: p.w > 900 ? 1.5 : 2, slots: p.slots, frame: pieceUrl(p), preview: pieceUrl(p, true) });
const asSticker = (p: Piece): Sticker => ({ id: p.id, name: p.name, w: p.w, h: p.h, src: pieceUrl(p), group: p.group as StickerGroup });

const ALL_FRAMES = [...FRAMES, ...MORE, ...THEMES], LAYOUTS0 = { ...LAYOUTS }, STICKERS0 = [...STICKERS];
export const isOurs = (kind: Kind, id: string) => (kind === "frame" ? [...ALL_FRAMES, ...KHMER].includes(id) : STICKERS0.some((s) => s.id === id));
export const isGroup = (kind: Kind, g: string) => (kind === "frame" ? g === "frames" || g === "khmer" : GROUPS.some(([id]) => id === g));

export type Shop = { home: Layout[]; frames: Layout[]; khmer: Layout[]; plain: Layout[]; stickers: Sticker[] };
/** `all` also lists the hidden ones, for the admin. Nothing hidden is forgotten: old links and prints still find it. */
export function openShop(pieces: Piece[], all = false): Shop {
  const by = new Map(pieces.map((p) => [`${p.kind} ${p.id}`, p]));
  const shown = (kind: Kind) => (x: { id: string }) => all || !by.get(`${kind} ${x.id}`)?.hidden;
  const named = <X extends { id: string; name: string }>(kind: Kind, x: X): X => { const n = by.get(`${kind} ${x.id}`)?.name; return n ? { ...x, name: n } : x; };
  const own = (tab: Tab) => pieces.filter((p) => p.kind === "frame" && p.made && p.group === tab).map(asLayout);
  const ours = (ids: string[]) => ids.map((id) => named("frame", LAYOUTS0[id]));
  const frames = [...own("frames"), ...ours(ALL_FRAMES)], khmer = [...own("khmer"), ...ours(KHMER)];
  const stickers = [...pieces.filter((p) => p.kind === "sticker" && p.made).map(asSticker), ...STICKERS0.map((s) => named("sticker", s))];
  // the drawing code looks things up by id
  for (const l of [...frames, ...khmer]) LAYOUTS[l.id] = l;
  for (const s of stickers) stickerById[s.id] = s;
  return { home: ours(FRAMES).filter(shown("frame")), frames: frames.filter(shown("frame")), khmer: khmer.filter(shown("frame")), plain: PLAIN.map((id) => LAYOUTS0[id]), stickers: stickers.filter(shown("sticker")) };
}
