type RGB = [number, number, number];
type Look = {
  /** how much of the real colour stays: 0 is black and white */
  sat?: number;
  contrast?: number;
  /** multiply, then add, for red, green and blue */
  gain?: RGB; lift?: RGB;
  /** darker corners, and film grain */
  vignette?: number; grain?: number;
  /** mixes in a blurred copy: "skin" only evens out soft areas, "glow" makes light areas shine */
  soft?: ["skin" | "glow", number];
  extra?: "film" | "glitch";
};

const LOOKS = {
  none: {},
  vintage: { sat: 0.62, gain: [0.9, 0.86, 0.74], lift: [32, 23, 26], vignette: 0.55, grain: 11 },
  gray: { sat: 0 },
  smooth: { soft: ["skin", 0.75], gain: [1.03, 1.02, 1.03], lift: [6, 5, 6] },
  mono: { sat: 0, contrast: 1.38, lift: [4, 4, 4] },
  sepia: { sat: 0, gain: [1.04, 0.9, 0.7], lift: [16, 10, 4] },
  bittersweet: { sat: 0.72, contrast: 1.06, gain: [1.02, 0.96, 0.92], lift: [8, 8, 16], vignette: 0.3 },
  ogvintage: { sat: 0.14, contrast: 0.94, gain: [1, 0.96, 0.85], lift: [18, 15, 10], vignette: 0.5, grain: 14 },
  fresh: { sat: 1.18, contrast: 1.06, gain: [0.99, 1.04, 1.05], lift: [8, 11, 12] },
  citrus: { sat: 0.85, contrast: 1.04, gain: [1.1, 0.96, 0.6], lift: [12, 8, 4] },
  y2015: { sat: 1.12, contrast: 1.18, gain: [1.02, 0.95, 1], lift: [4, 0, 24], vignette: 0.6 },
  focus: { sat: 0.92, contrast: 1.22, lift: [2, 2, 2], vignette: 1.15 },
  candy: { sat: 0.95, gain: [1.02, 0.84, 0.95], lift: [28, 14, 26] },
  eighties: { sat: 0.88, contrast: 0.96, gain: [1.08, 0.95, 0.82], lift: [20, 12, 14], vignette: 0.35, grain: 9 },
  nostalgia: { sat: 0.28, contrast: 1.16, gain: [1.03, 0.98, 0.86], lift: [10, 7, 2], vignette: 0.7, grain: 8 },
  ethereal: { soft: ["glow", 0.6], sat: 0.7, contrast: 0.92, gain: [0.99, 0.98, 1.02], lift: [12, 11, 16] },
  film: { sat: 0.06, contrast: 1.08, gain: [0.98, 0.94, 0.84], lift: [12, 10, 6], vignette: 0.9, grain: 26, extra: "film" },
  glitch: { sat: 1.1, contrast: 1.1, vignette: 0.35, extra: "glitch" },
  warm: { gain: [1.07, 1.01, 0.85], lift: [10, 4, 4] },
  pink: { gain: [0.86, 0.84, 0.86], lift: [38, 25, 34] },
  snow: { sat: 0.85, gain: [0.94, 0.97, 0.96], lift: [20, 21, 30] },
} satisfies Record<string, Look>;

export type FilterId = keyof typeof LOOKS;
export const FILTERS: { id: FilterId; name: string }[] = [
  { id: "none", name: "Normal" }, { id: "vintage", name: "Vintage" }, { id: "gray", name: "Grayscale" }, { id: "smooth", name: "Smooth" },
  { id: "mono", name: "B&W" }, { id: "sepia", name: "Sepia" }, { id: "bittersweet", name: "Bittersweet" }, { id: "ogvintage", name: "OG Vintage" },
  { id: "fresh", name: "Fresh" }, { id: "citrus", name: "Citrus" }, { id: "y2015", name: "2015" }, { id: "focus", name: "Focus" },
  { id: "candy", name: "Candy" }, { id: "eighties", name: "80s" }, { id: "nostalgia", name: "Nostalgia" }, { id: "film", name: "Old Film" },
  { id: "glitch", name: "Glitch" }, { id: "ethereal", name: "Ethereal" }, { id: "warm", name: "Golden hour" }, { id: "pink", name: "Lotus pink" }, { id: "snow", name: "River mist" },
];
export const filterName = (id: FilterId) => FILTERS.find((f) => f.id === id)!.name;

const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const context = (c: HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: true })!;

/** Film grain: the same random specks every time, so a photo looks the same on screen and in print. */
const NOISE = new Float32Array(65536);
for (let i = 0, seed = 7; i < NOISE.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; NOISE[i] = seed / 4294967296 - 0.5; }

/** Shrinking and growing a picture is a cheap blur that works in every browser. */
let tiny: HTMLCanvasElement | undefined, big: HTMLCanvasElement | undefined;
function blurred(src: HTMLCanvasElement, across: number) {
  const { width: W, height: H } = src, w = Math.min(across, W), h = Math.max(1, Math.round((H / W) * w));
  tiny ??= canvas(1, 1); big ??= canvas(1, 1);
  tiny.width = w; tiny.height = h; big.width = W; big.height = H;
  const a = context(tiny), b = context(big);
  a.imageSmoothingQuality = b.imageSmoothingQuality = "high";
  a.drawImage(src, 0, 0, w, h); b.drawImage(tiny, 0, 0, W, H);
  return b.getImageData(0, 0, W, H).data;
}

/**
 * Recolours a canvas in place. Works on raw pixels because Safari has no reliable canvas `filter`.
 * Sizes are relative to the picture, so the small live preview and the big photo look the same.
 */
export function paintFilter(cv: HTMLCanvasElement, id: FilterId) {
  if (id === "none" || !cv.width || !cv.height) return;
  const look: Look = LOOKS[id], ctx = context(cv), { width: W, height: H } = cv;
  const { sat = 1, contrast = 1, gain: [gr, gg, gb] = [1, 1, 1], lift: [lr, lg, lb] = [0, 0, 0], vignette = 0, grain = 0, soft, extra } = look;
  const img = ctx.getImageData(0, 0, W, H), d = img.data;
  const blur = soft && blurred(cv, soft[0] === "skin" ? 130 : 48), skin = soft?.[0] === "skin", amount = soft?.[1] ?? 0;
  const glitch = extra === "glitch", source = glitch ? d.slice() : d;
  const shift = Math.max(1, Math.round(W * 0.009)), line = H / 80, dot = Math.max(1, W / 640);
  // a few fixed scratches down the film
  const scratch = extra === "film" ? new Float32Array(W) : null;
  if (scratch) for (const [at, light] of [[0.07, 26], [0.23, 16], [0.31, -18], [0.52, 14], [0.68, 30], [0.86, -16], [0.93, 20]]) for (let k = 0; k < dot * 1.6; k++) scratch[Math.min(W - 1, Math.floor(at * W + k))] = light;
  const across = new Float32Array(W);
  for (let x = 0; x < W; x++) across[x] = (x / W - 0.5) ** 2;

  for (let y = 0, i = 0; y < H; y++) {
    const down = (y / H - 0.5) ** 2, dark = glitch && (y / line) % 1 < 0.38 ? 0.72 : 1, gy = Math.floor(y / dot);
    // some bands slip further sideways
    const slip = glitch ? shift * (Math.floor((y / H) * 23) % 7 === 3 ? 3 : 1) : 0;
    for (let x = 0; x < W; x++, i += 4) {
      let r = d[i], g = d[i + 1], b = d[i + 2];
      if (glitch) {
        r = source[(y * W + Math.min(W - 1, x + slip)) * 4]; b = source[(y * W + Math.max(0, x - slip)) * 4 + 2];
        const side = x / W; // magenta on the left, blue on the right
        r += 34 * (1 - side) - 12 * side; b += 22; g += 14 * side - 10 * (1 - side);
      }
      if (blur) {
        const br = blur[i], bg = blur[i + 1], bb = blur[i + 2];
        if (skin) { // eyes, hair and edges differ a lot from the blur, so they stay sharp
          const k = amount * Math.max(0, 1 - (Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb)) / 90);
          r += (br - r) * k; g += (bg - g) * k; b += (bb - b) * k;
        } else { r += (255 - r) * (br / 255) * amount * 0.6; g += (255 - g) * (bg / 255) * amount * 0.6; b += (255 - b) * (bb / 255) * amount * 0.6; }
      }
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      let v = dark, n = 0;
      if (vignette) v *= 1 - (across[x] + down) * vignette;
      if (grain) { const gx = Math.floor(x / dot); n = NOISE[((gy & 255) << 8) | (gx & 255)] * grain; }
      if (scratch) n += scratch[x];
      d[i] = (((l + (r - l) * sat - 128) * contrast + 128) * gr + lr) * v + n;
      d[i + 1] = (((l + (g - l) * sat - 128) * contrast + 128) * gg + lg) * v + n;
      d[i + 2] = (((l + (b - l) * sat - 128) * contrast + 128) * gb + lb) * v + n;
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function applyFilter(src: HTMLCanvasElement, id: FilterId): HTMLCanvasElement {
  if (id === "none") return src;
  const out = canvas(src.width, src.height);
  context(out).drawImage(src, 0, 0);
  paintFilter(out, id);
  return out;
}
