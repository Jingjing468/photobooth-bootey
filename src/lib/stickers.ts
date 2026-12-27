import type { Layout } from "./layouts";
/** Drawn stickers are SVG strings and cut-out stickers are images in /public/art; both draw the same on the page and in the PNG. */
import { angkor, hatSvg, knot, KRAMA, lotus, monument, palm, romduol } from "./motifs";

export const GROUPS = [
  ["emoji", "Emoji"], ["khmer", "Khmer"], ["wear", "To wear"], ["girls", "Girls"], ["words", "Words"], ["cool", "Cool"], ["lucky", "Lucky"],
  ["nature", "Nature"], ["shapes", "Shapes"], ["gems", "Gems"], ["penpal", "Penpal"], ["web", "Web"], ["christmas", "Christmas"],
] as const;
export type StickerGroup = (typeof GROUPS)[number][0];
export type Sticker = { id: string; name: string; w: number; h: number; src: string; group: StickerGroup };

const at = (x: number, y: number, s: number, body: string) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const drawn = (id: string, name: string, group: Sticker["group"], w: number, h: number, body: string): Sticker => ({
  id, name, group, w, h,
  src: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 4}" height="${h * 4}" viewBox="0 0 ${w} ${h}"><defs>${KRAMA}</defs>${body}</svg>`)}`,
});
const cut = (id: string, name: string, group: Sticker["group"], w: number, h: number): Sticker => ({ id, name, group, w, h, src: `/art/${id}.webp` });
const ear = (x: number, r: number) => `<g transform="translate(${x} 92) rotate(${r})"><ellipse cy="-40" rx="17" ry="50" fill="#FFF3DC" stroke="#EBCFA4" stroke-width="2"/><ellipse cy="-36" rx="8" ry="36" fill="#F0A98C"/></g>`;

/** Pictures in /public/stickers: [file name, name, width, height] */
const PICTURES: Partial<Record<StickerGroup, [string, string, number, number][]>> = {
  cool: [
    ["eightball", "Eight ball", 378, 378], ["shades", "Sunglasses", 394, 153], ["bolts", "Lightning", 383, 375], ["rockstar", "Rock star", 394, 404],
    ["flame", "Flame", 275, 392], ["teddy", "Cool teddy", 318, 292],
  ],
  lucky: [
    ["dice", "Dice", 378, 343], ["clover", "Four-leaf clover", 324, 368], ["luckyme", "Lucky me", 382, 354], ["seven", "Triple seven", 402, 322],
    ["card", "Queen of hearts", 316, 420], ["horseshoe", "Horseshoe", 320, 343], ["ticket", "Lucky ticket", 424, 236],
  ],
  web: [
    ["cursor", "Cursor", 254, 390], ["https", "https://", 408, 198], ["pixelheart", "Pixel heart", 431, 392], ["question", "Question", 431, 431],
    ["search", "Search bar", 420, 138], ["bubble", "Really?", 412, 215], ["song", "Now playing", 420, 156],
  ],
  nature: [
    ["hibiscus", "Hibiscus", 370, 360], ["hibiscus2", "Peach hibiscus", 370, 360], ["lily", "Lily", 358, 412], ["daisy", "Daisy", 376, 376],
    ["butterfly", "Butterfly", 382, 306], ["cherries", "Cherries", 364, 372], ["sprout", "Swirl flower", 352, 344], ["cloud", "Cloud", 375, 243],
  ],
  shapes: [
    ["star-pink", "Pink star", 390, 372], ["star-yellow", "Yellow star", 390, 372], ["star-green", "Green star", 390, 372], ["star-blue", "Blue star", 390, 372],
    ["star-purple", "Purple star", 390, 372], ["star-red", "Red star", 390, 372], ["pearl", "Pearl", 360, 360], ["pearls", "Pearls", 361, 314],
    ["silverheart", "Silver heart", 368, 338], ["gumdrop", "Pink bubble", 360, 360], ["burst-y", "Yellow burst", 420, 420], ["burst-p", "Pink burst", 400, 420],
    ["patch-p", "Pink patch hearts", 384, 357], ["patch-b", "Blue patch hearts", 384, 357], ["smile", "Smiley", 370, 370],
  ],
  girls: [
    ["bow-pink", "Pink bow", 388, 340], ["bow-cream", "Cream bow", 388, 340], ["bow-green", "Green bow", 388, 340], ["bow-red", "Red bow", 388, 340],
    ["tiara", "Tiara", 386, 349], ["lips", "Kiss", 394, 253], ["hearts", "Little hearts", 402, 221], ["lipstick", "Lipstick", 214, 375],
    ["camera", "Pink camera", 360, 326], ["kitty", "Kitty", 404, 339],
  ],
  penpal: [
    ["envelope", "Love letter", 402, 295], ["stamp", "Stamp", 292, 360], ["clip", "Paper clip", 203, 308], ["washi", "Washi tape", 404, 170],
    ["button", "Button", 344, 344], ["note", "Pink note", 326, 374],
  ],
  gems: [
    ["gem-heart-r", "Ruby heart", 356, 323], ["gem-heart-p", "Pink gem heart", 356, 323], ["gem-heart-c", "Diamond heart", 356, 323], ["gem-star-t", "Teal gem star", 382, 364],
    ["gem-star-g", "Gold gem star", 382, 364], ["gem-fl-v", "Violet gem flower", 370, 352], ["gem-fl-g", "Green gem flower", 370, 352], ["gem-fl-o", "Amber gem flower", 370, 352],
    ["gem-round-b", "Blue gem", 368, 368], ["gem-round-p", "Pink gem", 368, 368], ["gem-sq", "Sapphire", 368, 368], ["gem-drop", "Ruby drop", 208, 384],
  ],
  words: [
    ["w-xoxo", "XOXO", 342, 170], ["w-main", "Main character", 503, 265], ["w-stargirl", "Star girl", 422, 316], ["w-young", "Forever young", 412, 232],
    ["w-cool", "Cool", 404, 216], ["w-cute", "So cute", 414, 424], ["w-bestie", "Best friends", 417, 239], ["w-member", "It girl club", 422, 260],
    ["w-sun", "Ray of sunshine", 430, 430], ["w-wanted", "Wanted", 458, 208], ["w-km-love", "\u179f\u17d2\u179a\u179b\u17b6\u1789\u17cb", 428, 178], ["w-km-friend", "\u1798\u17b7\u178f\u17d2\u178f\u179b\u17d2\u17a2", 370, 180],
    ["w-km-smile", "\u1789\u1789\u17b9\u1798", 396, 232],
  ],
  christmas: [
    ["tree", "Christmas tree", 341, 406], ["santa", "Santa hat", 400, 294], ["snowman", "Snowman", 216, 406], ["cane", "Candy cane", 275, 404],
    ["cookie", "Cookie", 360, 360], ["cocoa", "Hot cocoa", 374, 363], ["holly", "Holly", 426, 228], ["gift-p", "Pink gift", 336, 325],
    ["gift-r", "Red gift", 336, 325], ["flake-blue", "Blue snowflake", 338, 378], ["flake-gold", "Gold snowflake", 338, 378], ["flake-red", "Red snowflake", 338, 378],
    ["flake-pink", "Pink snowflake", 338, 378], ["ginger", "Gingerbread star", 366, 416], ["bauble", "Bauble", 310, 405],
  ],
};

export const STICKERS: Sticker[] = [
  drawn("mokot", "Apsara crown", "wear", 136, 134, at(68, 148, 1, hatSvg("mokot"))),
  cut("hat", "Palm leaf hat", "wear", 585, 403),
  drawn("krama", "Krama headscarf", "wear", 150, 86, at(66, 68, 1, hatSvg("krama"))),
  drawn("romduol", "Romduol flower", "wear", 90, 84, romduol(45, 48, 1)),
  drawn("ears", "Rabbit ears", "wear", 160, 116, `${ear(52, -10)}${ear(108, 10)}<path d="M18 112Q80 62 142 112" stroke="#8F2F1B" stroke-width="10" fill="none" stroke-linecap="round"/>`),
  drawn("angkor", "Angkor Wat", "khmer", 290, 160, at(145, 154, 1, angkor())),
  cut("bayon", "Bayon tower", "khmer", 720, 1030),
  drawn("monument", "Independence Monument", "khmer", 220, 310, at(110, 306, 1, monument())),
  drawn("palm", "Sugar palm", "khmer", 200, 350, at(100, 344, 1, palm())),
  drawn("lotus", "Lotus", "khmer", 110, 78, lotus(55, 68, 1)),
  drawn("knot", "Krama knot", "khmer", 92, 74, knot(46, 20, 1)),
  cut("ansom", "Num ansom", "khmer", 560, 567),
  cut("tray", "Winnowing tray", "khmer", 476, 479),
  cut("woven", "Woven basket", "khmer", 316, 316),
  cut("baskets", "Fans and baskets", "khmer", 600, 843),
  { id: "bootey", name: "Bootey", group: "girls", w: 586, h: 547, src: "/me/bootey-sticker.webp" },
  ...Object.entries(PICTURES).flatMap(([group, list]) => list.map(([id, name, w, h]) => ({ id, name, group: group as StickerGroup, w, h, src: `/stickers/${id}.webp` }))),
];
export const stickerById: Record<string, Sticker> = Object.fromEntries(STICKERS.map((s) => [s.id, s]));

/** Paintings used as photo paper. Keys are prefixed so they never clash with a sticker. */
export const SCENES = ["angkor", "countryside", "preah-vihear", "pagoda"] as const;

type Pictures = Record<string, HTMLImageElement>;
/** One broken picture of the admin's shouldn't stop the rest. */
const added = () => Promise.all(Object.values(stickerById).filter((s) => s.src.startsWith("/api/")).map(async (s) => [s.id, await load(s.src).catch(() => null)] as const)).then((l) => Object.fromEntries(l.filter((x): x is readonly [string, HTMLImageElement] => !!x[1])));
const load = async (src: string) => { const img = new Image(); img.src = src; await img.decode(); return img; };
let loading: Promise<Pictures> | undefined;
/** Loads every sticker and painting, plus the chosen layout's own frame, ready to be drawn on a canvas. */
export async function loadStickers(layout: Layout): Promise<Pictures> {
  const all = [...STICKERS.map((s) => [s.id, s.src]), ...SCENES.map((s) => [`scene-${s}`, `/art/${s}.webp`])];
  loading ??= Promise.all(all.map(async ([id, src]) => [id, await load(src)] as const)).then(Object.fromEntries<HTMLImageElement>).catch((e) => { loading = undefined; throw e; });
  const [ours, own, frame] = await Promise.all([loading, added(), layout.frame && load(layout.frame)]);
  const stickers = { ...ours, ...own };
  return frame ? { ...stickers, [`frame-${layout.id}`]: frame } : stickers;
}
