/** The diary's own writing: studio tales, news from behind the scenes and new frame collections. Visitors' stories live in the data folder. */
import type { Category } from "@/lib/diary";
import { stories } from "./event";
import { km } from "./km";

export type Entry = {
  slug: string; category: Extract<Category, "tale" | "behind" | "edition">; title: string; intro: string; body: string[]; quote?: string;
  /** `cut`: a cut-out that stands on coloured paper instead of filling the frame */
  image: { src: string; w: number; h: number; cut?: boolean; at?: string };
  /** frames shown in the story, each one a link that opens it in the photobooth */
  frames?: string[];
  link?: { href: string; label: string };
};

const tale = (i: number, slug: string, image: Entry["image"]): Entry => ({ slug, category: "tale", title: stories[i].title, intro: stories[i].body[0], body: stories[i].body.slice(1), quote: stories[i].quote, image });

export const entries: Entry[] = [
  tale(3, "stone-faces", { src: "/art/bayon.webp", w: 720, h: 1030, cut: true }),
  tale(0, "painted-sky", { src: "/art/preah-vihear.webp", w: 1200, h: 1500, at: "50% 70%" }),
  tale(1, "first-strip", { src: "/diary/pagoda.webp", w: 624, h: 780 }),
  tale(2, "rice-field", { src: "/art/countryside.webp", w: 736, h: 414, at: "24% 60%" }),
  {
    slug: "a-strip-that-prints-itself", category: "behind", title: "A strip that prints itself", image: { src: "/me/strip-bootey.png", w: 439, h: 1320, cut: true },
    intro: "Open the home page and wait a second. A photo strip slides out of the slot, a little at a time, the way the old machines did it.",
    body: ["It took a few tries. An earlier home page was a whole room with four cartoon characters in it. They have moved out. Now there is one strip, one slot and one letter.", "Turn the strip over and the letter is on the back, where people have always written things they were too shy to say at the front."],
    link: { href: "/", label: "Watch it print" },
  },
  {
    slug: "khmer-frames-get-a-button", category: "behind", title: "Khmer frames get their own button", image: { src: "/art/baskets.webp", w: 900, h: 1260, cut: true },
    intro: "At first the Khmer frames sat in one long row with everything else, and you had to scroll to find them. That didn't feel right.",
    body: ["So they have their own button in the photobooth now. Culture comes first: Angkor, silk, lotus, the Water Festival, New Year. The durians follow after."],
    link: { href: "/studio?frame=km-angkor", label: "Open the Khmer frames" },
  },
  {
    slug: "why-there-is-a-diary", category: "behind", title: "Why there is a diary now", image: { src: "/me/bootey-sticker.webp", w: 586, h: 547, cut: true },
    intro: "A photo remembers what everybody looked like. It forgets who was laughing, and what about. The diary is for that part.",
    body: ["Every page starts out private. If you choose to share one, somebody at the studio reads it before anybody else can see it, and you can take it back whenever you like.", "There are no likes to count and nobody to follow. Just pages."],
    link: { href: "/stories/share", label: "Write a page" },
  },
  {
    slug: "the-khmer-collection", category: "edition", title: "The Khmer collection", image: { src: "/art/angkor.webp", w: 1200, h: 675 },
    intro: "Golden silk, lotus ponds, a red krama and the smile of the Bayon. Eleven frames to stand inside.",
    body: ["Each one leaves room for your faces and keeps its patterns at the edges. Choose a frame below and it opens in the photobooth, ready to go."],
    frames: ["km-silk", "km-angkor", "km-lotus", "km-krama", "km-newyear", "km-bayon"],
  },
  {
    slug: "a-day-at-the-durian-farm", category: "edition", title: "A day at the durian farm", image: { src: "/frames/km-durian-shop.webp", w: 1200, h: 1500, cut: true },
    intro: "Five frames about a farm girl, her krama and a great many durians.",
    body: ["There is the farm, the shop, the truck and one frame that is simply in love with durian. Bring friends who agree about the smell."],
    frames: ["km-durian-shop", "km-durian-farm", "km-durian-love", "km-neari", "km-durian-truck"],
  },
  {
    slug: "the-scrapbook-box", category: "edition", title: "The scrapbook box", image: { src: "/frames/vinylred.webp", w: 576, h: 1024, cut: true },
    intro: "Records, ticket stubs and taped corners, for photos that should look like they were found in a drawer.",
    body: ["These were made for people who still keep the ticket. Put on a song first. It shows in the photos."],
    frames: ["vinylred", "vinylpink", "scrapbook", "memories", "ticketcam"],
  },
];
export const entry = (slug: string) => entries.find((e) => e.slug === slug);

/** Looks in both languages, so a Khmer word finds a story too. */
export function findEntries(category: Category | undefined, q: string) {
  const want = q.toLocaleLowerCase();
  return entries.filter((e) => (!category || e.category === category) && (!want || [e.title, e.intro, ...e.body].some((s) => `${s} ${km[s] ?? ""}`.toLocaleLowerCase().includes(want))));
}
