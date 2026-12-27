import { BACKGROUNDS, decorFor, paintBorder, TEMPLATES, type BorderId } from "./designs";
import { applyFilter, type FilterId } from "./filters";
import type { Layout } from "./layouts";
import { stickerById } from "./stickers";
import { event } from "@/content/event";

export type FontId = "moul" | "swash" | "hand" | "label";
type Base = { id: string; x: number; y: number; rot: number; size: number };
export type StickerItem = Base & { kind: "sticker"; sticker: string; flip?: boolean };
export type TextItem = Base & { kind: "text"; text: string; font: FontId; color: string };
export type Item = StickerItem | TextItem;
export type Design = { template: string; background: string; border: BorderId; filter: FilterId; caption: string; decor: boolean; items: Item[];
  /** left out: printed on plain paper, not on ready-made frames */
  date?: boolean; time?: boolean; doodle?: Stroke[] };
/** one line drawn by hand: x, y, x, y… in the layout's units */
export type Stroke = { color: string; size: number; points: number[] };
export type Art = Record<string, HTMLImageElement>;

/** next/font hashes family names, so read the real ones from the page. */
export function fontOf(id: FontId) {
  return cssVar(`--f-${id}`) || "serif";
}
const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
/** Khmer letters fall through to Kantumruy Pro when the chosen font has none. */
const fontString = (id: FontId, px: number) => `${id === "moul" ? 400 : 700} ${px}px ${fontOf(id)}, ${cssVar("--f-khmer") || "serif"}, sans-serif`;
export const loadFonts = () => Promise.all((["moul", "swash", "hand", "label"] as const).map((f) => document.fonts.load(fontString(f, 40), "Angkor អង្គរ")));

function drawCover(c: CanvasRenderingContext2D, img: HTMLCanvasElement, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height), sw = w / s, sh = h / s;
  c.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}
function fitText(c: CanvasRenderingContext2D, text: string, font: FontId, px: number, max: number) {
  c.font = fontString(font, px);
  const w = c.measureText(text).width;
  if (w > max) c.font = fontString(font, (px * max) / w);
}

const filtered = new WeakMap<HTMLCanvasElement, Map<FilterId, HTMLCanvasElement>>();
export function withFilter(photo: HTMLCanvasElement, id: FilterId) {
  let m = filtered.get(photo);
  if (!m) filtered.set(photo, (m = new Map()));
  let hit = m.get(id);
  if (!hit) m.set(id, (hit = applyFilter(photo, id)));
  return hit;
}

/** today, as printed under the caption */
const stamp = () => { const d = new Date(); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`; };

const clock = () => new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
export const showsDate = (l: Layout, d: Design) => d.date ?? !l.frame;
const when = (l: Layout, d: Design) => [showsDate(l, d) && stamp(), d.time && clock()].filter(Boolean).join("  ");

/** Moves stickers, words and doodles along when the print changes to another layout. */
export function refit(d: Design, from: Layout, to: Layout): Design {
  const kx = to.w / from.w, ky = to.h / from.h, k = Math.min(to.w, 1000) / Math.min(from.w, 1000);
  return {
    ...d,
    items: d.items.map((i) => ({ ...i, x: i.x * kx, y: i.y * ky, size: i.size * k })),
    doodle: d.doodle?.map((s) => ({ ...s, size: s.size * k, points: s.points.map((p, i) => p * (i % 2 ? ky : kx)) })),
  };
}

/** A ready-made frame brings its own paper and words, so only the photos and the frame are drawn. */
function drawFramed(c: CanvasRenderingContext2D, l: Layout, d: Design, photos: HTMLCanvasElement[], art: Art) {
  c.fillStyle = "#fff"; c.fillRect(0, 0, l.w, l.h);
  const under = 3; // photos reach a little under the frame, so no white shows at its edges
  l.slots.forEach((slot, i) => {
    if (!photos[i]) return;
    const s = { ...slot, x: slot.x - under, y: slot.y - under, w: slot.w + under * 2, h: slot.h + under * 2 };
    c.save(); c.translate(s.x + s.w / 2, s.y + s.h / 2); c.rotate(((s.r ?? 0) * Math.PI) / 180);
    c.beginPath(); c.rect(-s.w / 2, -s.h / 2, s.w, s.h); c.clip();
    drawCover(c, withFilter(photos[i], d.filter), -s.w / 2, -s.h / 2, s.w, s.h); c.restore();
  });
  const img = art[`frame-${l.id}`];
  if (img) c.drawImage(img, 0, 0, l.w, l.h);
  const text = when(l, d);
  if (!text) return;
  // frames without a place for it get the orange corner date of old film cameras
  const s = l.slots[l.slots.length - 1], spot = l.stamp;
  c.save(); c.textBaseline = "alphabetic"; c.textAlign = spot && !spot.align ? "center" : "right";
  c.font = fontString("label", spot ? 24 * Math.min(1.25, l.w / 600) : Math.min(26, s.w * 0.06));
  if (!spot || spot.align) { c.shadowColor = "rgba(90,20,0,.7)"; c.shadowBlur = 5; }
  c.fillStyle = spot?.color ?? "#FFB45E";
  if (spot) c.fillText(text, spot.x, spot.y);
  else { c.translate(s.x + s.w / 2, s.y + s.h / 2); c.rotate(((s.r ?? 0) * Math.PI) / 180); c.fillText(text, s.w / 2 - s.w * 0.04, s.h / 2 - s.w * 0.04); }
  c.restore();
}

/** Everything except the movable items: paper, border, photos, decorations, caption. */
export function drawBase(c: CanvasRenderingContext2D, l: Layout, d: Design, photos: HTMLCanvasElement[], art: Art) {
  if (l.frame) return drawFramed(c, l, d, photos, art);
  const t = TEMPLATES.find((x) => x.id === d.template) ?? TEMPLATES[0], bg = BACKGROUNDS.find((x) => x.id === d.background) ?? BACKGROUNDS[0];
  bg.paint(c, l.w, l.h, art);
  l.slots.forEach((s, i) => {
    const { radius, stroke, tape } = t.photo, width = Math.min(t.photo.width ?? 0, l.slots.length === 1 || s.r ? 14 : 6);
    c.save();
    c.translate(s.x + s.w / 2, s.y + s.h / 2); c.rotate(((s.r ?? 0) * Math.PI) / 180); c.translate(-s.w / 2, -s.h / 2);
    if (stroke) {
      c.save(); c.shadowColor = "rgba(60,35,15,.32)"; c.shadowBlur = 16; c.shadowOffsetY = 5; c.fillStyle = stroke;
      c.beginPath(); c.roundRect(-width, -width, s.w + width * 2, s.h + width * 2, radius ? radius + width : 2); c.fill(); c.restore();
    }
    c.save(); c.beginPath(); c.roundRect(0, 0, s.w, s.h, radius); c.clip();
    if (photos[i]) drawCover(c, withFilter(photos[i], d.filter), 0, 0, s.w, s.h);
    else { c.fillStyle = "#E4D2A8"; c.fillRect(0, 0, s.w, s.h); }
    c.restore();
    if (tape) { c.save(); c.translate(i % 2 ? s.w - 46 : 46, -4); c.rotate(i % 2 ? 0.45 : -0.45); c.fillStyle = "rgba(227,176,75,.85)"; c.fillRect(-52, -14, 104, 28); c.fillStyle = "rgba(255,255,255,.4)"; for (let x = -48; x < 50; x += 16) c.fillRect(x, -14, 7, 28); c.restore(); }
    c.restore();
  });
  paintBorder(c, d.border, l.w, l.h);
  if (d.decor) for (const o of decorFor(t, l)) drawSticker(c, art, o.sticker, o.x, o.y, o.size, o.rot);

  // caption: sits between the last photo and the paper's edge
  const room = l.h - l.footer, mid = l.footer + room * 0.5, unit = Math.min(l.w / 600, 1.75, room / 165);
  c.save(); c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = bg.ink;
  if (bg.plate) { // busy papers get a label under the words
    c.save(); c.fillStyle = "rgba(255,250,235,.94)"; c.beginPath(); c.roundRect(l.w * 0.13, l.footer + room * 0.13, l.w * 0.74, room * 0.68, 22); c.fill(); c.restore();
  }
  fitText(c, d.caption, t.font, (t.font === "moul" ? 44 : 50) * unit, l.w * 0.68);
  c.fillText(d.caption, l.w / 2, mid + 6 * unit);
  c.font = fontString("label", 20 * unit);
  c.fillText([event.name, when(l, d)].filter(Boolean).join("  "), l.w / 2, mid + 44 * unit);
  c.restore();
}

function drawSticker(c: CanvasRenderingContext2D, art: Art, id: string, x: number, y: number, size: number, rot: number, flip = false) {
  const s = stickerById[id], img = art[id];
  if (!s || !img) return;
  const h = (size * s.h) / s.w;
  c.save(); c.translate(x, y); c.rotate((rot * Math.PI) / 180); if (flip) c.scale(-1, 1);
  c.shadowColor = "rgba(60,35,15,.28)"; c.shadowBlur = 8; c.shadowOffsetY = 3;
  c.drawImage(img, -size / 2, -h / 2, size, h); c.restore();
}

let measurer: CanvasRenderingContext2D | null = null;
export function itemBox(i: Item): { w: number; h: number } {
  if (i.kind === "sticker") { const s = stickerById[i.sticker]; return { w: i.size, h: (i.size * s.h) / s.w }; }
  measurer ??= document.createElement("canvas").getContext("2d")!;
  measurer.font = fontString(i.font, i.size);
  return { w: Math.max(30, measurer.measureText(i.text || " ").width + i.size * 0.3), h: i.size * 1.25 };
}

export function drawItems(c: CanvasRenderingContext2D, items: Item[], art: Art) {
  for (const i of items) {
    if (i.kind === "sticker") { drawSticker(c, art, i.sticker, i.x, i.y, i.size, i.rot, i.flip); continue; }
    c.save(); c.translate(i.x, i.y); c.rotate((i.rot * Math.PI) / 180);
    c.font = fontString(i.font, i.size); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    c.strokeStyle = i.color.toUpperCase() === "#FFFFFF" ? "rgba(60,34,20,.75)" : "rgba(255,253,248,.95)"; c.lineWidth = i.size * 0.14;
    c.strokeText(i.text, 0, 0); c.fillStyle = i.color; c.fillText(i.text, 0, 0); c.restore();
  }
}

/** Doodles go on top of everything. */
export function drawDoodle(c: CanvasRenderingContext2D, strokes: Stroke[] = []) {
  c.save(); c.lineCap = c.lineJoin = "round";
  for (const { color, size, points: p } of strokes) {
    c.strokeStyle = color; c.lineWidth = size; c.beginPath(); c.moveTo(p[0], p[1]);
    // curve through the middle of each pair of points, so quick lines don't look jagged
    for (let i = 2; i < p.length - 2; i += 2) c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
    c.lineTo(p[p.length - 2], p[p.length - 1]); c.stroke();
  }
  c.restore();
}

export async function exportPng(l: Layout, d: Design, photos: HTMLCanvasElement[], art: Art): Promise<Blob> {
  const cv = document.createElement("canvas");
  cv.width = Math.round(l.w * l.scale); cv.height = Math.round(l.h * l.scale);
  const c = cv.getContext("2d");
  if (!c) throw new Error("Canvas is unavailable");
  c.scale(l.scale, l.scale);
  drawBase(c, l, d, photos, art); drawItems(c, d.items, art); drawDoodle(c, d.doodle);
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("Could not create the image"))), "image/png"));
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
export const fileName = (at = Date.now()) => `bootey-photobooth-${new Date(at).toISOString().slice(0, 19).replace(/[:T]/g, "-")}.png`;
