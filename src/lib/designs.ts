import type { Layout } from "./layouts";

type Ctx = CanvasRenderingContext2D;
type Art = Record<string, HTMLImageElement>;
/** `plate` puts a label under the caption, for papers too busy to read words on */
export type Background = { id: string; name: string; ink: string; css: string; plate?: boolean; paint: (c: Ctx, w: number, h: number, art: Art) => void };

const fill = (c: Ctx, w: number, h: number, ...cols: string[]) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  cols.forEach((k, i) => g.addColorStop(cols.length > 1 ? i / (cols.length - 1) : 0, k));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
};
/** petals around a point: n copies of a leaf shape, r long */
const petals = (c: Ctx, x: number, y: number, r: number, n: number, turn = 0, fat = 0.42) => {
  for (let i = 0; i < n; i++) {
    c.save(); c.translate(x, y); c.rotate(turn + (Math.PI * 2 * i) / n);
    c.beginPath(); c.moveTo(0, -r * 0.14); c.bezierCurveTo(-r * fat, -r * 0.4, -r * fat, -r * 0.72, 0, -r); c.bezierCurveTo(r * fat, -r * 0.72, r * fat, -r * 0.4, 0, -r * 0.14); c.fill(); c.restore();
  }
};
/** phka chan, the four-petal flower of Khmer textiles */
const flower = (c: Ctx, x: number, y: number, r: number) => { petals(c, x, y, r, 4); petals(c, x, y, r * 0.66, 4, Math.PI / 4, 0.3); };
const diamond = (c: Ctx, x: number, y: number, rx: number, ry = rx) => { c.beginPath(); c.moveTo(x, y - ry); c.lineTo(x + rx, y); c.lineTo(x, y + ry); c.lineTo(x - rx, y); c.closePath(); c.fill(); };
/** covers the paper with a painting, keeping `fy` (0 top, 1 bottom) in view */
const scene = (id: string, fy: number) => (c: Ctx, w: number, h: number, art: Art) => {
  const img = art[`scene-${id}`];
  if (!img) return fill(c, w, h, "#CFE8DF");
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / s, sh = h / s;
  c.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) * fy, sw, sh, 0, 0, w, h);
};
/** staggered repeat */
const tile = (w: number, h: number, step: number, fn: (x: number, y: number, i: number) => void) => {
  let i = 0;
  for (let y = step / 2, row = 0; y < h + step; y += step, row++) for (let x = row % 2 ? 0 : step / 2; x < w + step; x += step) fn(x, y, i++);
};
const checks = (c: Ctx, w: number, h: number, s: number, col: string) => {
  c.fillStyle = col;
  for (let x = 0; x < w; x += s * 2) c.fillRect(x, 0, s, h);
  for (let y = 0; y < h; y += s * 2) c.fillRect(0, y, w, s);
};

const KRAMA_CSS = (a: string, b: string) => `repeating-linear-gradient(0deg,${a} 0 7px,transparent 7px 14px),repeating-linear-gradient(90deg,${a} 0 7px,transparent 7px 14px),${b}`;
export const BACKGROUNDS: Background[] = [
  { id: "white", name: "White", ink: "#421720", css: "#FFFFFF", paint: (c, w, h) => fill(c, w, h, "#FFFFFF") },
  { id: "sky", name: "Soft blue", ink: "#421720", css: "#D5E4F8", paint: (c, w, h) => fill(c, w, h, "#DFEAFA", "#CCDEF6") },
  { id: "blush", name: "Soft pink", ink: "#421720", css: "#FADCE6", paint: (c, w, h) => fill(c, w, h, "#FCE6ED", "#F8D3DF") },
  { id: "butter", name: "Butter", ink: "#421720", css: "#FCEBC4", paint: (c, w, h) => fill(c, w, h, "#FDF2D6", "#FAE4B2") },
  { id: "dawn", name: "Dawn", ink: "#421720", css: "linear-gradient(#cfe0f8,#fbe0e6,#ffdcb8)", paint: (c, w, h) => fill(c, w, h, "#CFE0F8", "#FBE0E6", "#FFDCB8") },
  { id: "angkor", name: "Angkor and elephants", ink: "#8F2F1B", plate: true, css: "url(/art/angkor.webp) center/cover", paint: scene("angkor", 0.5) },
  { id: "countryside", name: "Rice fields", ink: "#36592F", plate: true, css: "url(/art/countryside.webp) center/cover", paint: scene("countryside", 0.5) },
  { id: "preah-vihear", name: "Preah Vihear", ink: "#36592F", plate: true, css: "url(/art/preah-vihear.webp) center/cover", paint: scene("preah-vihear", 1) },
  { id: "pagoda", name: "Pagoda sky", ink: "#8F2F1B", plate: true, css: "url(/art/pagoda.webp) center/cover", paint: scene("pagoda", 1) },
  { id: "krama", name: "Red krama", ink: "#8F2F1B", plate: true, css: KRAMA_CSS("#b8351f8c", "#fff8e6"), paint: (c, w, h) => { fill(c, w, h, "#FFF8E6"); checks(c, w, h, 25, "rgba(184,53,31,.5)"); } },
  { id: "krama-blue", name: "Blue krama", ink: "#14595C", plate: true, css: KRAMA_CSS("#1f7f828c", "#fff8e6"), paint: (c, w, h) => { fill(c, w, h, "#FFF8E6"); checks(c, w, h, 25, "rgba(31,127,130,.5)"); } },
  { id: "silk", name: "Gold silk", ink: "#7A2616", plate: true, css: "radial-gradient(#fff0c4 22%,transparent 24%) 0 0/14px 14px,#d99a34", paint: (c, w, h) => { fill(c, w, h, "#EDBE5E", "#D0902C"); tile(w, h, 74, (x, y, i) => { c.fillStyle = i % 2 ? "rgba(255,244,208,.75)" : "rgba(143,47,27,.4)"; flower(c, x, y, i % 2 ? 22 : 15); }); } },
  { id: "lacquer", name: "Red lacquer", ink: "#F7DD93", css: "radial-gradient(#e3b04b 18%,transparent 20%) 0 0/14px 14px,#8f2f1b", paint: (c, w, h) => { fill(c, w, h, "#A63A20", "#742414"); c.fillStyle = "rgba(227,176,75,.55)"; tile(w, h, 80, (x, y, i) => (i % 2 ? flower(c, x, y, 20) : diamond(c, x, y, 6))); } },
  { id: "teal", name: "Studio wall", ink: "#14595C", css: "radial-gradient(#fff 20%,transparent 22%) 0 0/14px 14px,#a9d6cc", paint: (c, w, h) => { fill(c, w, h, "#D5ECE4", "#9DD0C5"); c.fillStyle = "rgba(255,255,255,.6)"; tile(w, h, 78, (x, y) => flower(c, x, y, 20)); } },
  { id: "palmleaf", name: "Palm leaf", ink: "#6B4428", css: "repeating-linear-gradient(0deg,#ebcb8c 0 9px,#d6ad66 9px 10px)", paint: (c, w, h) => { fill(c, w, h, "#F1D9A2", "#E0BC78"); c.fillStyle = "rgba(140,90,40,.28)"; for (let y = 0; y < h; y += 62) c.fillRect(0, y, w, 2.5); for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? "rgba(110,70,30,.09)" : "rgba(255,255,255,.15)"; c.fillRect((i * 7919) % w, (i * 104729) % h, 5 + (i % 9), 1.6); } } },
];

export const BORDERS = [
  { id: "none", name: "No border" }, { id: "lotus", name: "Lotus petals" }, { id: "krama", name: "Krama edge" },
  { id: "temple", name: "Temple gold" }, { id: "gold", name: "Gold line" }, { id: "flags", name: "Festival flags" },
] as const;
export type BorderId = (typeof BORDERS)[number]["id"];

export function paintBorder(c: Ctx, id: BorderId, w: number, h: number) {
  const m = Math.min(w, 1000) / 600; // border weight follows paper size
  /** walks the four edges; fn draws one unit standing on the edge and pointing inwards */
  const edges = (step: number, fn: (len: number, i: number) => void) => {
    ([[0, 0, 0, w], [w, 0, 1, h], [w, h, 2, w], [0, h, 3, h]] as const).forEach(([x, y, q, len]) => {
      const n = Math.round(len / step), s = len / n;
      for (let i = 0; i < n; i++) { c.save(); c.translate(x, y); c.rotate((q * Math.PI) / 2); c.translate(s * (i + 0.5), 0); fn(s, i); c.restore(); }
    });
  };
  const ring = (t: number, fn: () => void) => { c.save(); c.beginPath(); c.rect(0, 0, w, h); c.rect(t, t, w - t * 2, h - t * 2); c.clip("evenodd"); fn(); c.restore(); };
  c.save();
  if (id === "lotus") {
    ring(6 * m, () => { c.fillStyle = "#8F2F1B"; c.fillRect(0, 0, w, h); });
    const leaf = (r: number, wide: number, y: number) => { c.beginPath(); c.moveTo(-wide, y); c.bezierCurveTo(-wide, y + r * 0.6, -wide * 0.3, y + r * 0.8, 0, y + r); c.bezierCurveTo(wide * 0.3, y + r * 0.8, wide, y + r * 0.6, wide, y); c.fill(); };
    edges(30 * m, (s) => { c.fillStyle = "#8F2F1B"; leaf(24 * m, s * 0.5, 4 * m); c.fillStyle = "#E9BC5A"; leaf(18 * m, s * 0.36, 4 * m); c.fillStyle = "#C2512B"; leaf(10 * m, s * 0.18, 4 * m); });
  } else if (id === "krama") {
    ring(20 * m, () => { c.fillStyle = "#FFF8E6"; c.fillRect(0, 0, w, h); checks(c, w, h, 6.7 * m, "rgba(184,53,31,.62)"); });
    c.strokeStyle = "#8F2F1B"; c.lineWidth = 2 * m; c.strokeRect(20 * m, 20 * m, w - 40 * m, h - 40 * m);
  } else if (id === "temple") {
    ring(17 * m, () => { c.fillStyle = "#8F2F1B"; c.fillRect(0, 0, w, h); });
    edges(26 * m, (s, i) => { c.fillStyle = i % 2 ? "#E9BC5A" : "#F7DD93"; diamond(c, 0, 8.5 * m, s * 0.36, 6 * m); });
    c.strokeStyle = "#E3B04B"; c.lineWidth = 2.5 * m; c.strokeRect(17 * m, 17 * m, w - 34 * m, h - 34 * m);
  } else if (id === "gold") {
    c.strokeStyle = "#D9A441"; c.lineWidth = 5 * m; c.strokeRect(11 * m, 11 * m, w - 22 * m, h - 22 * m);
    c.lineWidth = 1.8 * m; c.strokeRect(19 * m, 19 * m, w - 38 * m, h - 38 * m);
    c.fillStyle = "#D9A441"; for (const [x, y] of [[15, 15], [w / m - 15, 15], [15, h / m - 15], [w / m - 15, h / m - 15]]) diamond(c, x * m, y * m, 14 * m);
  } else if (id === "flags") {
    const cols = ["#C2512B", "#E3B04B", "#1F7F82", "#FFF8E6", "#5F8A4E"];
    for (const flip of [false, true]) {
      c.save(); if (flip) { c.translate(0, h); c.scale(1, -1); }
      const n = Math.round(w / (40 * m)), s = w / n;
      for (let i = 0; i < n; i++) { c.fillStyle = cols[i % 5]; c.beginPath(); c.moveTo(s * i, 0); c.lineTo(s * (i + 1), 0); c.lineTo(s * (i + 0.5), 32 * m); c.fill(); }
      c.fillStyle = "#6B4428"; c.fillRect(0, 0, w, 4 * m); c.restore();
    }
  }
  c.restore();
}

export type Decor = { sticker: string; x: number; y: number; size: number; rot: number };
export type Template = {
  id: string; name: string; background: string; border: BorderId; title: string; font: "moul" | "swash" | "hand" | "label";
  photo: { radius: number; stroke?: string; width?: number; tape?: boolean };
  /** corner decorations: [sticker, slot index, corner x, corner y, size, rotation] */
  corners: [string, number, 0 | 1, 0 | 1, number, number][];
};

export const TEMPLATES: Template[] = [
  { id: "simple", name: "Simple", background: "white", border: "none", title: "good times", font: "label", photo: { radius: 10 }, corners: [] },
  { id: "dawn", name: "Dawn", background: "dawn", border: "none", title: "slow days", font: "label", photo: { radius: 22, stroke: "#FFFFFF", width: 6 }, corners: [["lotus", 0, 1, 1, 0.16, 8]] },
  { id: "angkor", name: "Angkor", background: "angkor", border: "temple", title: "អង្គរវត្ត", font: "moul", photo: { radius: 4, stroke: "#FFF8E6", width: 8 }, corners: [["romduol", 0, 0, 0, 0.15, -12], ["angkor", 1, 1, 1, 0.22, 4], ["lotus", 2, 0, 1, 0.17, -8], ["bayon", 3, 1, 1, 0.17, 4]] },
  { id: "countryside", name: "Countryside", background: "countryside", border: "none", title: "ស្រុកស្រែ", font: "moul", photo: { radius: 14, stroke: "#FFFDF6", width: 9 }, corners: [["hat", 0, 0, 0, 0.24, -10], ["lotus", 1, 1, 1, 0.17, 8], ["ansom", 2, 0, 1, 0.18, -6], ["palm", 3, 1, 1, 0.17, 3]] },
  { id: "preah-vihear", name: "Preah Vihear", background: "preah-vihear", border: "none", title: "ប្រាសាទព្រះវិហារ", font: "moul", photo: { radius: 0, stroke: "#FFF6DC", width: 13, tape: true }, corners: [["romduol", 0, 1, 0, 0.15, 10], ["lotus", 1, 0, 1, 0.17, -10], ["romduol", 2, 1, 1, 0.13, 14], ["lotus", 3, 0, 1, 0.18, -6]] },
  { id: "pagoda", name: "Pchum Ben", background: "pagoda", border: "gold", title: "ភ្ជុំបិណ្ឌ", font: "moul", photo: { radius: 4, stroke: "#F7DD93", width: 7 }, corners: [["lotus", 0, 0, 0, 0.18, -12], ["ansom", 1, 1, 1, 0.2, 6], ["lotus", 2, 0, 1, 0.16, -8], ["woven", 3, 1, 1, 0.16, 8]] },
  { id: "krama", name: "Krama", background: "krama", border: "none", title: "មិត្តភាព", font: "moul", photo: { radius: 28, stroke: "#FFFDF6", width: 11 }, corners: [["knot", 0, 0, 0, 0.18, -14], ["romduol", 1, 1, 1, 0.15, 8], ["lotus", 2, 0, 1, 0.17, -8], ["knot", 3, 1, 1, 0.17, 10]] },
  { id: "royal", name: "Royal silk", background: "silk", border: "lotus", title: "អនុស្សាវរីយ៍", font: "moul", photo: { radius: 4, stroke: "#8F2F1B", width: 7 }, corners: [["mokot", 0, 0, 0, 0.17, -14], ["lotus", 1, 1, 1, 0.17, 10], ["angkor", 2, 0, 1, 0.22, -4], ["romduol", 3, 1, 1, 0.15, 10]] },
  { id: "city", name: "Phnom Penh", background: "teal", border: "flags", title: "ភ្នំពេញ", font: "moul", photo: { radius: 12, stroke: "#FFFDF6", width: 8 }, corners: [["romduol", 0, 1, 0, 0.14, 10], ["lotus", 1, 0, 1, 0.16, -10], ["palm", 2, 1, 1, 0.14, 4], ["monument", 3, 0, 1, 0.17, -3]] },
];

export function decorFor(t: Template, l: Layout): Decor[] {
  const strip = l.id === "strip", unit = Math.min(l.w, 1000);
  const x0 = Math.min(...l.slots.map((s) => s.x)), x1 = Math.max(...l.slots.map((s) => s.x + s.w)), y0 = Math.min(...l.slots.map((s) => s.y)), y1 = Math.max(...l.slots.map((s) => s.y + s.h));
  // strips decorate each photo; wider papers keep decorations on the outer edge, clear of faces
  const outer: [number, number][] = [[x0, y0], [x1, y0 + (y1 - y0) * 0.47], [x0, y0 + (y1 - y0) * 0.72], [x1, y1]];
  return t.corners.flatMap(([sticker, slot, cx, cy, size, rot], i) => {
    if (l.slots.length === 1 && i === 1) return [];
    const s = l.slots[slot], [px, py] = strip ? [s.x + cx * s.w, s.y + cy * s.h] : outer[i];
    const full = size * unit * (strip ? 1 : 0.85), half = full / 2;
    const clamp = (v: number, max: number) => Math.min(max - half * 0.92, Math.max(half * 0.92, v));
    return [{ sticker, x: clamp(px, l.w), y: clamp(py, l.h), size: full, rot }];
  });
}
