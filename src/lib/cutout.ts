/** Cutting see-through windows and backgrounds out of a picture, in the admin's browser. */
import type { Slot } from "./layouts";

export type Mask = Uint8Array;
type Box = { x0: number; y0: number; x1: number; y1: number };

/** Everything connected to the starting points that looks alike. `alpha` looks for see-through parts instead of a colour. */
function spread(d: Uint8ClampedArray, W: number, H: number, starts: number[], like: (i: number) => boolean, seen: Mask = new Uint8Array(W * H)) {
  const list: number[] = [];
  for (const s of starts) if (!seen[s] && like(s)) { seen[s] = 1; list.push(s); }
  for (let n = 0; n < list.length; n++) {
    const i = list[n], x = i % W;
    if (x > 0 && !seen[i - 1] && like(i - 1)) { seen[i - 1] = 1; list.push(i - 1); }
    if (x < W - 1 && !seen[i + 1] && like(i + 1)) { seen[i + 1] = 1; list.push(i + 1); }
    if (i >= W && !seen[i - W] && like(i - W)) { seen[i - W] = 1; list.push(i - W); }
    if (i < W * (H - 1) && !seen[i + W] && like(i + W)) { seen[i + W] = 1; list.push(i + W); }
  }
  return list;
}
const boxOf = (list: number[], W: number): Box => { let x0 = W, y0 = Infinity, x1 = 0, y1 = 0; for (const i of list) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return { x0, y0, x1, y1 }; };
const colour = (d: Uint8ClampedArray, W: number, H: number, x: number, y: number) => { const c = [0, 0, 0]; let n = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const i = (Y * W + X) * 4; c[0] += d[i]; c[1] += d[i + 1]; c[2] += d[i + 2]; n++; } return c.map((v) => v / n); };
const near = (d: Uint8ClampedArray, c: number[], t: number) => (i: number) => d[i * 4 + 3] > 40 && Math.max(Math.abs(d[i * 4] - c[0]), Math.abs(d[i * 4 + 1] - c[1]), Math.abs(d[i * 4 + 2] - c[2])) <= t;

/** Clears a list of pixels plus the soft line around them, and small specks left inside. */
function clear(d: Uint8ClampedArray, W: number, H: number, list: number[], grow: number) {
  const m = new Uint8Array(W * H), { x0, y0, x1, y1 } = boxOf(list, W);
  for (const i of list) m[i] = 1;
  const X0 = Math.max(0, x0 - 1), X1 = Math.min(W - 1, x1 + 1), Y0 = Math.max(0, y0 - 1), Y1 = Math.min(H - 1, y1 + 1), seen = new Uint8Array(W * H);
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
    const s = y * W + x;
    if (m[s] || seen[s]) continue;
    let out = false;
    const g = spread(d, W, H, [s], (i) => { const a = i % W, b = (i / W) | 0; if (a < X0 || a > X1 || b < Y0 || b > Y1) { out = true; return false; } return !m[i]; }, seen);
    if (!out && g.length < 1200 && boxInside(boxOf(g, W), x0, y0, x1, y1)) for (const i of g) m[i] = 1;
  }
  let edge = list;
  for (let r = 0; r < grow; r++) { const next: number[] = []; for (const i of edge) { const x = i % W; for (const n of [x > 0 ? i - 1 : i, x < W - 1 ? i + 1 : i, i >= W ? i - W : i, i < W * (H - 1) ? i + W : i]) if (!m[n]) { m[n] = 1; next.push(n); } } edge = next; }
  for (let i = 0; i < m.length; i++) if (m[i]) d[i * 4 + 3] = 0;
}
const boxInside = (b: Box, x0: number, y0: number, x1: number, y1: number) => b.x0 > x0 && b.x1 < x1 && b.y0 > y0 && b.y1 < y1;

/** Taps a window: false when nothing was cut. */
export function cutAt(img: ImageData, x: number, y: number, tolerance: number) {
  const { data: d, width: W, height: H } = img;
  if (d[(y * W + x) * 4 + 3] <= 40) return false;
  const list = spread(d, W, H, [y * W + x], near(d, colour(d, W, H, x, y), tolerance));
  if (list.length < W * H * 0.004) return false;
  clear(d, W, H, list, 2);
  return true;
}
export function cutBox({ data: d, width: W, height: H }: ImageData, b: Box) {
  for (let y = Math.max(0, b.y0); y <= Math.min(H - 1, b.y1); y++) for (let x = Math.max(0, b.x0); x <= Math.min(W - 1, b.x1); x++) d[(y * W + x) * 4 + 3] = 0;
}

/** The smallest tilted box around a shape, trying every half degree. */
function tilted(list: number[], W: number, H: number): Slot {
  const { x0, x1, y0, y1 } = boxOf(list, W), left = new Map<number, [number, number]>();
  for (const i of list) { const x = i % W, y = (i / W) | 0, e = left.get(y); if (!e) left.set(y, [x, x]); else { if (x < e[0]) e[0] = x; if (x > e[1]) e[1] = x; } }
  const pts: [number, number][] = []; for (const [y, [a, b]] of left) pts.push([a, y], [b, y]);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  let best = { area: Infinity, r: 0, x: cx, y: cy, w: 0, h: 0 };
  for (let r = -40; r <= 40; r += 0.5) {
    const c = Math.cos((-r * Math.PI) / 180), s = Math.sin((-r * Math.PI) / 180);
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const [px, py] of pts) { const a = (px - cx) * c - (py - cy) * s, b = (px - cx) * s + (py - cy) * c; if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b; }
    const w = a1 - a0 + 1, h = b1 - b0 + 1, area = w * h, ma = (a0 + a1) / 2, mb = (b0 + b1) / 2;
    // straight wins unless tilting is clearly a better fit: hearts and circles should not lean
    if (area < best.area * (r === 0 ? 1.04 : 1) && (r === 0 || area < (x1 - x0 + 1) * (y1 - y0 + 1) * 0.94)) best = { area, r, x: cx + ma * c + mb * s, y: cy - ma * s + mb * c, w, h };
  }
  const g = Math.max(2, W * 0.004), w = best.w + g, h = best.h + g;
  return { x: (best.x - w / 2) / W, y: (best.y - h / 2) / H, w: w / W, h: h / W, ...(best.r && { r: best.r }) };
}

/** Every see-through window, in reading order. Sizes are parts of the picture's width; x of its width, y of its height. */
export function windowsOf({ data: d, width: W, height: H }: ImageData): Slot[] {
  const seen = new Uint8Array(W * H), open = (i: number) => d[i * 4 + 3] <= 40, all: { list: number[]; edge: boolean }[] = [];
  for (let i = 0; i < W * H; i++) {
    if (seen[i] || !open(i)) continue;
    const list = spread(d, W, H, [i], open, seen);
    if (list.length < W * H * 0.004) continue;
    const b = boxOf(list, W);
    all.push({ list, edge: b.x0 === 0 || b.y0 === 0 || b.x1 === W - 1 || b.y1 === H - 1 });
  }
  // see-through parts at the rim are usually just the space around the frame
  const inner = all.filter((a) => !a.edge), slots = (inner.length ? inner : all).map((a) => tilted(a.list, W, H));
  const mid = (s: Slot) => s.y + (s.h * W) / H / 2;
  slots.sort((a, b) => mid(a) - mid(b));
  const rows: Slot[][] = [];
  for (const s of slots) { const r = rows[rows.length - 1]; if (r && Math.abs(mid(s) - mid(r[0])) < (Math.min(s.h, r[0].h) * W) / H * 0.35) r.push(s); else rows.push([s]); }
  return rows.flatMap((r) => r.sort((a, b) => a.x - b.x)).slice(0, 12);
}

export const hasHoles = ({ data: d }: ImageData) => { let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] <= 40) n++; return n > (d.length / 4) * 0.01; };
/** Takes away a plain background, starting from the picture's own corners and edges. */
export function dropBackground(img: ImageData, tolerance = 26) {
  const { data: d, width: W, height: H } = img, c = colour(d, W, H, 2, 2), like = near(d, c, tolerance), rim: number[] = [];
  for (let x = 0; x < W; x++) rim.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) rim.push(y * W, y * W + W - 1);
  const list = spread(d, W, H, rim, like);
  for (const i of list) d[i * 4 + 3] = 0;
  // one soft step, so the edge isn't jagged
  for (const i of list) for (const n of [i - 1, i + 1, i - W, i + W]) if (n >= 0 && n < W * H && d[n * 4 + 3] === 255) d[n * 4 + 3] = 130;
}
export async function open(src: Blob | string, max: number) {
  const blob = typeof src === "string" ? await fetch(src).then((r) => r.blob()) : src;
  const b = await createImageBitmap(blob), k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k));
  c.getContext("2d", { willReadFrequently: true })!.drawImage(b, 0, 0, c.width, c.height); b.close();
  return c;
}
/** Cuts away the empty space around a sticker. */
export function trim(c: HTMLCanvasElement) {
  const g = c.getContext("2d", { willReadFrequently: true })!, { data: d, width: W, height: H } = g.getImageData(0, 0, c.width, c.height);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let i = 0; i < W * H; i++) if (d[i * 4 + 3] > 12) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  const o = document.createElement("canvas"); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
  o.getContext("2d")!.drawImage(c, -x0, -y0);
  return o;
}
const blobOf = (c: HTMLCanvasElement, type: string) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), type, 0.93));
/** A see-through picture of at most 4 MB (Vercel accepts 4.5): as PNG, else WebP where the browser can make it, else a little smaller. */
export async function png(c: HTMLCanvasElement): Promise<Blob> {
  for (const type of ["image/png", "image/webp"]) { const b = await blobOf(c, type); if (b.size < 4_000_000) return b; }
  const o = document.createElement("canvas"); o.width = Math.round(c.width * 0.8); o.height = Math.round(c.height * 0.8);
  o.getContext("2d")!.drawImage(c, 0, 0, o.width, o.height);
  return png(o);
}
