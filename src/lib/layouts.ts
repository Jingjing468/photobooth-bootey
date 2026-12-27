export type Slot = { x: number; y: number; w: number; h: number; r?: number };
export type Layout = { id: string; name: string; w: number; h: number; slots: Slot[]; footer: number; scale: number;
  /** a ready-made frame laid over the photos; its windows are see-through */
  frame?: string;
  /** a light picture for lists; frames in public/frames have theirs in the folder small */
  preview?: string;
  /** where the date and time go on a ready-made frame; without it they sit on the last photo */
  stamp?: Stamp };
export type Stamp = { x: number; y: number; color: string; align?: "right" };

const grid = (cols: number, rows: number, h: number): Slot[] =>
  Array.from({ length: cols * rows }, (_, i) => ({ x: 50 + (i % cols) * 560, y: 50 + Math.floor(i / cols) * (h + 20), w: 540, h }));

/** Ready-made frames. The pictures are in public/frames, the slots are where their windows are. */
const frame = (id: string, name: string, w: number, h: number, slots: Slot[]): Layout => ({ id, name, w, h, footer: h, scale: w > 900 ? 1.5 : 2, slots, frame: `/frames/${id}.webp` });
const FRAME_LAYOUTS = [
  frame("cowgirl", "Cowgirl", 600, 1836, [{ x: 32.3, y: 177.2, w: 541.3, h: 349.7 }, { x: 31.1, y: 556.9, w: 540.1, h: 349.7 }, { x: 28.7, y: 936.5, w: 540.1, h: 348.5 }]),
  frame("chiikawa", "Little friends", 600, 1728, [{ x: 31.4, y: 227.7, w: 529.3, h: 337.7 }, { x: 33, y: 585.9, w: 527.7, h: 323.6 }, { x: 34.6, y: 929.8, w: 527.7, h: 323.6 }, { x: 37.7, y: 1273.8, w: 527.7, h: 339.3 }]),
  frame("classical", "Classical", 600, 1791, [{ x: 91.6, y: 385.3, w: 429.5, h: 323.7 }, { x: 88.4, y: 768.9, w: 431.1, h: 325.3 }, { x: 88.4, y: 1154.2, w: 429.5, h: 325.3 }]),
  frame("spiderman", "Spider-Man", 1000, 1777, [{ x: 153.5, y: 230.6, w: 329.5, h: 293.5, r: 2 }, { x: 143.2, y: 522.6, w: 329.5, h: 293.5, r: 2 }, { x: 132.8, y: 814.5, w: 329.5, h: 293.5, r: 2 }, { x: 122.4, y: 1106.5, w: 329.5, h: 293.5, r: 2 }]),
  frame("favorite", "Favorite person", 660, 1577, [{ x: 45.2, y: 39, w: 514.9, h: 400.2 }, { x: 45.2, y: 474.3, w: 514.9, h: 401 }, { x: 45.2, y: 912.8, w: 514.9, h: 401 }]),
  frame("star", "Star", 600, 1683, [{ x: 88.9, y: 87.3, w: 423.8, h: 381 }, { x: 88.9, y: 525.4, w: 420.6, h: 379.4 }, { x: 87.3, y: 957.1, w: 423.8, h: 371.4 }]),
  frame("spidey", "Little Spidey", 600, 1970, [{ x: 33.2, y: 36.8, w: 531.2, h: 545.5 }, { x: 33.2, y: 647.4, w: 531.2, h: 547.8 }, { x: 33.2, y: 1277.1, w: 531.2, h: 546.6 }]),
];
/** Our own designs, offered in the photobooth and when changing the layout afterwards. */
const theme = (id: string, name: string, w: number, h: number, slots: Slot[], stamp: Stamp): Layout => ({ ...frame(id, name, w, h, slots), stamp });
const THEME_LAYOUTS = [
  theme("noir", "Classic black", 600, 1760, [{x: 36, y: 40, w: 528, h: 384}, {x: 36, y: 446, w: 528, h: 384}, {x: 36, y: 852, w: 528, h: 384}, {x: 36, y: 1258, w: 528, h: 384}], {x: 300, y: 1738, color: "#d9ccd1"}),
  theme("vintage", "Vintage", 600, 1786, [{x: 0, y: 0, w: 600, h: 420}, {x: 0, y: 430, w: 600, h: 420}, {x: 0, y: 936, w: 600, h: 420}, {x: 0, y: 1366, w: 600, h: 420}], {x: 584, y: 1770, color: "#ffb45e", align: "right"}),
  theme("withlove", "With love", 600, 1800, [{x: 85, y: 52, w: 430, h: 374}, {x: 85, y: 444, w: 430, h: 374}, {x: 85, y: 836, w: 430, h: 374}, {x: 85, y: 1228, w: 430, h: 374}], {x: 300, y: 1764, color: "#fff"}),
  theme("holidays", "Holidays", 600, 1800, [{x: 40, y: 44, w: 520, h: 380}, {x: 40, y: 440, w: 520, h: 380}, {x: 40, y: 836, w: 520, h: 380}, {x: 40, y: 1232, w: 520, h: 380}], {x: 300, y: 1762, color: "#c98a9c"}),
  theme("lucky", "Lucky 777", 600, 1810, [{x: 34, y: 70, w: 532, h: 370}, {x: 34, y: 456, w: 532, h: 370}, {x: 34, y: 842, w: 532, h: 370}, {x: 34, y: 1228, w: 532, h: 370}], {x: 300, y: 1794, color: "#4d3f72"}),
  theme("cheers", "Cheers to 2027", 600, 1840, [{x: 62, y: 70, w: 476, h: 340}, {x: 62, y: 440, w: 476, h: 340}, {x: 62, y: 960, w: 476, h: 340}, {x: 62, y: 1330, w: 476, h: 340}], {x: 300, y: 1728, color: "#fff"}),
  theme("snowday", "Snow day", 600, 1840, [{x: 52, y: 60, w: 496, h: 376}, {x: 52, y: 468, w: 496, h: 376}, {x: 52, y: 876, w: 496, h: 376}, {x: 52, y: 1284, w: 496, h: 376}], {x: 300, y: 1708, color: "#6b9cc4"}),
  theme("winter", "Winter hearts", 1200, 1500, [{x: 74, y: 130, w: 500, h: 560}, {x: 626, y: 130, w: 500, h: 560}, {x: 74, y: 750, w: 500, h: 560}, {x: 626, y: 750, w: 500, h: 560}], {x: 600, y: 1476, color: "#6b8fb3"}),
  theme("pinkgrid", "Pink stripes", 1200, 1500, [{x: 70, y: 70, w: 520, h: 580}, {x: 610, y: 70, w: 520, h: 580}, {x: 70, y: 670, w: 520, h: 580}, {x: 610, y: 670, w: 520, h: 580}], {x: 600, y: 1464, color: "#c9708f"}),
  theme("club", "Club card", 1200, 760, [{x: 86, y: 150, w: 400, h: 440}], {x: 300, y: 118, color: "#764a55"}),
];
/** More ready-made frames, offered in the photobooth but not on the home page. */
const MORE_LAYOUTS = [
  frame("minions", "Minions", 576, 1024, [{ x: 101.9, y: 65.8, w: 262.2, h: 196.9, r: -17 }, { x: 344.9, y: 269.2, w: 210.7, h: 215.5, r: 8 }, { x: 97.7, y: 391.8, w: 209.9, h: 212.6, r: -14.9 }, { x: 262.9, y: 665.9, w: 258.5, h: 193.9, r: 16 }]),
  frame("zootopia", "Zootopia", 576, 1024, [{ x: 52, y: 178.9, w: 365.2, h: 297.3, r: -7 }, { x: 150.4, y: 601, w: 380.5, h: 307.3, r: 4 }]),
  frame("powerpuff", "Powerpuff", 576, 1024, [{ x: 331.2, y: 70.6, w: 184.8, h: 177.1, r: 1.7 }, { x: 60, y: 424.9, w: 184.4, h: 175.2, r: -5 }, { x: 306, y: 763.3, w: 188.2, h: 179.5, r: 1.7 }]),
  theme("puffstamps", "Powerpuff stamps", 576, 1024, [{ x: 78.2, y: 169.4, w: 421.8, h: 303.2, r: -6.2 }, { x: 75.8, y: 544.2, w: 425.6, h: 304.3, r: -8.7 }], { x: 288, y: 948, color: "#b9707a" }),
  theme("buttercup", "Buttercup", 576, 419, [{ x: 61.3, y: 78.8, w: 448, h: 256.7 }], { x: 300, y: 330, color: "#FFB45E" }),
  frame("totoro", "Totoro", 576, 820, [{ x: 81.6, y: 87.2, w: 427.6, h: 503.1 }]),
  frame("spiderscrap", "Spider scrapbook", 576, 1024, [{ x: 182.1, y: 248.1, w: 288.9, h: 188.2, r: 9.5 }, { x: 148.6, y: 449.8, w: 288.6, h: 187.4, r: 9.4 }, { x: 114.2, y: 652.1, w: 289.2, h: 187.4, r: 9.6 }]),
  frame("birthday", "Happy birthday", 576, 1024, [{ x: 312.6, y: 76, w: 197, h: 199.4, r: 6.1 }, { x: 37.6, y: 316.9, w: 218.3, h: 214.5, r: -4.4 }, { x: 307.4, y: 576.3, w: 241.8, h: 244.7, r: 4.9 }]),
  frame("yellowbunny", "Yellow bunny", 550, 1708, [{ x: 93.9, y: 69.1, w: 388.7, h: 405.5, r: 1.2 }, { x: 78.8, y: 606.3, w: 386.5, h: 415.2, r: 1.2 }, { x: 61.8, y: 1149.8, w: 384, h: 424.9, r: 1.2 }]),
  frame("starbooth", "Star booth", 576, 1024, [{ x: 163.2, y: 131.6, w: 248.9, h: 197 }, { x: 162.7, y: 353.6, w: 248.9, h: 197 }, { x: 161.6, y: 574.3, w: 249.6, h: 196.5 }]),
  theme("matcha", "Matcha club", 600, 1840, [{ x: 56, y: 112, w: 488, h: 344 }, { x: 56, y: 496, w: 488, h: 344 }, { x: 56, y: 880, w: 488, h: 344 }, { x: 56, y: 1264, w: 488, h: 344 }], { x: 300, y: 1792, color: "#7d9a5c" }),
  theme("clipboard", "Polka clipboard", 1200, 1800, [{ x: 92, y: 380, w: 498, h: 550 }, { x: 610, y: 380, w: 498, h: 550 }, { x: 92, y: 950, w: 498, h: 550 }, { x: 610, y: 950, w: 498, h: 550 }], { x: 600, y: 1718, color: "#8a675a" }),
  theme("dots", "Blue dots", 1200, 1500, [{ x: 86, y: 70, w: 500, h: 566 }, { x: 614, y: 70, w: 500, h: 566 }, { x: 86, y: 660, w: 500, h: 566 }, { x: 614, y: 660, w: 500, h: 566 }], { x: 790, y: 1452, color: "#5c6374" }),
  frame("pinkframes", "Pink frames", 576, 1024, [{ x: 167.2, y: 64.4, w: 358.5, h: 257.3, r: 2.8 }, { x: 49.4, y: 383.8, w: 358.6, h: 258.4, r: -3.1 }, { x: 157.1, y: 708.3, w: 371.3, h: 267.1, r: 3.7 }]),
  frame("digicam", "Digicam", 576, 1024, [{ x: 102.7, y: 316.8, w: 179.1, h: 262, r: -17.6 }, { x: 291.3, y: 273.3, w: 211, h: 277, r: 12.4 }, { x: 98.8, y: 600.6, w: 266.5, h: 197.5, r: 6 }]),
  frame("memories", "Memories", 576, 1024, [{ x: 203.6, y: 270, w: 230, h: 176, r: -0.3 }, { x: 204.5, y: 455.6, w: 230.1, h: 175.5, r: -0.3 }, { x: 206.6, y: 641.6, w: 229.1, h: 178, r: -0.4 }]),
  frame("scrapbook", "Scrapbook", 576, 1024, [{ x: 384, y: 64, w: 158, h: 158, r: 7 }, { x: 54, y: 452, w: 204, h: 204, r: -6 }, { x: 306, y: 758, w: 214, h: 206, r: 5 }]),
  frame("greenvibes", "Green vibes", 576, 1024, [{ x: 90.1, y: 148.6, w: 176.7, h: 232.9, r: -9.9 }, { x: 300.3, y: 211.7, w: 179.6, h: 235.8, r: 6.2 }, { x: 94.2, y: 504.9, w: 180.5, h: 238.2, r: 4.4 }, { x: 314.6, y: 577.8, w: 175.4, h: 231.5, r: -6.8 }]),
  frame("luckystar", "Lucky star", 576, 1024, [{ x: 108.5, y: 387.5, w: 361, h: 250 }, { x: 325.8, y: 106.8, w: 182.3, h: 242, r: 13.9 }, { x: 63.7, y: 593.5, w: 173, h: 228.7, r: -16.5 }]),
  frame("vinylpink", "Pink vinyl", 576, 1024, [{ x: 171.9, y: 49.3, w: 221.2, h: 225.5, r: -13.3 }, { x: 308.1, y: 328.2, w: 212.4, h: 216.1, r: 19.2 }, { x: 189.5, y: 622.6, w: 222.7, h: 226.6, r: -12.6 }]),
  frame("vinylred", "Red vinyl", 576, 1024, [{ x: 227, y: 95.8, w: 205.9, h: 211.7, r: 22.2 }, { x: 252.3, y: 397.4, w: 213, h: 217.9, r: -15.5 }, { x: 202.8, y: 703.4, w: 202.6, h: 208.5, r: 14.3 }]),
  frame("ticketcam", "Classical ticket", 550, 1100, [{ x: 197.1, y: 295.9, w: 244.2, h: 184.2, r: 13.1 }, { x: 149.6, y: 503.7, w: 244.9, h: 185.2, r: 12.8 }, { x: 102.7, y: 712.6, w: 244.1, h: 185.1, r: 13.1 }]),
];
export const MORE = MORE_LAYOUTS.map((l) => l.id);
/** The Khmer frames, under their own button in the photobooth. */
const KHMER_LAYOUTS = [
  theme("km-boat", "Water Festival", 600, 1920, [{ x: 42, y: 44, w: 516, h: 358 }, { x: 42, y: 420, w: 516, h: 358 }, { x: 42, y: 796, w: 516, h: 358 }, { x: 42, y: 1172, w: 516, h: 358 }], { x: 300, y: 1902, color: "#cfdcf5" }),
  theme("km-pagoda", "Pagoda sky", 600, 1900, [{ x: 42, y: 44, w: 516, h: 384 }, { x: 42, y: 448, w: 516, h: 384 }, { x: 42, y: 852, w: 516, h: 384 }], { x: 300, y: 1868, color: "#a8783a" }),
  theme("km-ansom", "Khmer treats", 1200, 1500, [{ x: 62, y: 62, w: 526, h: 516 }, { x: 612, y: 62, w: 526, h: 516 }, { x: 62, y: 602, w: 526, h: 516 }, { x: 612, y: 602, w: 526, h: 516 }], { x: 606, y: 1474, color: "#6d8a58" }),
  theme("km-krama", "Red krama", 600, 1810, [{ x: 42, y: 46, w: 516, h: 370 }, { x: 42, y: 436, w: 516, h: 370 }, { x: 42, y: 826, w: 516, h: 370 }, { x: 42, y: 1216, w: 516, h: 370 }], { x: 300, y: 1764, color: "#a86a55" }),
  theme("km-angkor", "Angkor sunset", 600, 1920, [{ x: 42, y: 44, w: 516, h: 364 }, { x: 42, y: 424, w: 516, h: 364 }, { x: 42, y: 804, w: 516, h: 364 }, { x: 42, y: 1184, w: 516, h: 364 }], { x: 300, y: 1904, color: "#f3b98a" }),
  theme("km-silk", "Golden silk", 600, 1840, [{ x: 76, y: 74, w: 448, h: 462 }, { x: 76, y: 588, w: 448, h: 462 }, { x: 76, y: 1102, w: 448, h: 462 }], { x: 300, y: 1816, color: "#e3b98a" }),
  theme("km-lotus", "Lotus pond", 600, 1860, [{ x: 48, y: 52, w: 504, h: 364 }, { x: 48, y: 440, w: 504, h: 364 }, { x: 48, y: 828, w: 504, h: 364 }, { x: 48, y: 1216, w: 504, h: 364 }], { x: 300, y: 1836, color: "#2f7f78" }),
  theme("km-newyear", "Khmer New Year", 1200, 1500, [{ x: 70, y: 292, w: 520, h: 500 }, { x: 610, y: 292, w: 520, h: 500 }, { x: 70, y: 812, w: 520, h: 500 }, { x: 610, y: 812, w: 520, h: 500 }], { x: 600, y: 1478, color: "#a8683a" }),
  theme("km-village", "Rice fields", 600, 1900, [{ x: 42, y: 44, w: 516, h: 424 }, { x: 42, y: 488, w: 516, h: 424 }, { x: 42, y: 932, w: 516, h: 424 }], { x: 300, y: 1870, color: "#5d7a4a" }),
  theme("km-bayon", "Bayon smile", 1200, 1500, [{ x: 64, y: 90, w: 640, h: 594 }, { x: 64, y: 744, w: 640, h: 620 }], { x: 600, y: 1484, color: "#d5e0c4" }),
  theme("km-capital", "Phnom Penh", 1200, 1500, [{ x: 62, y: 62, w: 526, h: 560 }, { x: 612, y: 62, w: 526, h: 560 }, { x: 62, y: 646, w: 526, h: 560 }, { x: 612, y: 646, w: 526, h: 560 }], { x: 890, y: 1404, color: "#6b8fb3" }),
  theme("km-durian-farm", "Durian farm", 600, 1960, [{ x: 42, y: 112, w: 516, h: 392 }, { x: 42, y: 526, w: 516, h: 392 }, { x: 42, y: 940, w: 516, h: 392 }], { x: 300, y: 1944, color: "#f1f7d8" }),
  theme("km-durian-shop", "Durian shop", 1200, 1500, [{ x: 60, y: 330, w: 650, h: 470 }, { x: 60, y: 826, w: 650, h: 470 }], { x: 600, y: 1466, color: "#8a6236" }),
  theme("km-durian-love", "Sweet durian", 600, 2084, [{ x: 66, y: 64, w: 468, h: 350 }, { x: 66, y: 460, w: 468, h: 350 }, { x: 66, y: 856, w: 468, h: 350 }, { x: 66, y: 1252, w: 468, h: 350 }], { x: 300, y: 2068, color: "#8a6236" }),
  theme("km-neari", "Neary krama", 600, 1900, [{ x: 42, y: 44, w: 516, h: 408 }, { x: 42, y: 472, w: 516, h: 408 }, { x: 42, y: 900, w: 516, h: 408 }], { x: 300, y: 1842, color: "#4c6b3c" }),
  theme("km-durian-truck", "Durian truck", 1200, 920, [{ x: 58, y: 168, w: 530, h: 400 }, { x: 612, y: 168, w: 530, h: 400 }], { x: 1172, y: 902, color: "#fffdf2", align: "right" }),
];
export const KHMER = KHMER_LAYOUTS.map((l) => l.id);
export const THEMES = THEME_LAYOUTS.map((l) => l.id);
export const FRAMES = FRAME_LAYOUTS.map((l) => l.id);

/** Sizes are in design units; `scale` turns them into export pixels. `footer` is where the caption area starts. */
export const LAYOUTS: Record<string, Layout> = {
  strip: { id: "strip", name: "Four-cut strip", w: 600, h: 1800, footer: 1610, scale: 2, slots: Array.from({ length: 4 }, (_, i) => ({ x: 40, y: 44 + i * 392, w: 520, h: 374 })) },
  duo: { id: "duo", name: "Two together", w: 1000, h: 1500, footer: 1276, scale: 1.6, slots: [{ x: 54, y: 54, w: 892, h: 600 }, { x: 54, y: 676, w: 892, h: 600 }] },
  single: { id: "single", name: "Single photo", w: 1000, h: 1240, footer: 970, scale: 1.6, slots: [{ x: 60, y: 60, w: 880, h: 900 }] },
  grid4: { id: "grid4", name: "Square four", w: 1200, h: 1500, footer: 1270, scale: 1.5, slots: grid(2, 2, 600) },
  story3: { id: "story3", name: "One big, two small", w: 1200, h: 1500, footer: 1270, scale: 1.5, slots: [{ x: 50, y: 50, w: 1100, h: 690 }, { x: 50, y: 760, w: 540, h: 510 }, { x: 610, y: 760, w: 540, h: 510 }] },
  scrap5: { id: "scrap5", name: "Scrapbook five", w: 1200, h: 1500, footer: 1290, scale: 1.5, slots: [{ x: 64, y: 66, w: 520, h: 380, r: -3 }, { x: 622, y: 78, w: 510, h: 380, r: 2.5 }, { x: 66, y: 876, w: 520, h: 380, r: 2.5 }, { x: 618, y: 868, w: 520, h: 380, r: -2.5 }, { x: 270, y: 446, w: 660, h: 440, r: 1 }] },
  grid6: { id: "grid6", name: "Six squares", w: 1200, h: 1500, footer: 1282, scale: 1.5, slots: grid(2, 3, 396) },
  ...Object.fromEntries([...FRAME_LAYOUTS, ...MORE_LAYOUTS, ...THEME_LAYOUTS, ...KHMER_LAYOUTS].map((l) => [l.id, l])),
};

export const PLAIN = ["strip", "duo", "single", "grid4", "story3", "scrap5", "grid6"];
