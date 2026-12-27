/** Shapes and limits shared by the diary's pages and its server. */
export const OCCASIONS = ["birthday", "wedding", "graduation", "occasion"] as const;
export const SECTIONS = ["everyday", ...OCCASIONS] as const;
export type Section = (typeof SECTIONS)[number];
/** private: only with its link · pending: waiting for the admin · published · declined */
export type Status = "private" | "pending" | "published" | "declined";
export type Picture = { src: string; w: number; h: number };
export type Story = { id: string; section: Section; title: string; body: string; name: string; happenedOn: string; status: Status; featured: boolean; createdAt: number; photos: Picture[] };
export type Letter = { to: string; from: string; body: string; createdAt: number; photo: Picture | null };

/** `hearts` is 1 to 5. */
export type Review = { id: string; name: string; body: string; hearts: number; status: Exclude<Status, "private">; createdAt: number };

export const LIMITS = { review: 400, title: 90, body: 6000, name: 40, letter: 3000, photos: 3, bytes: 12 * 1024 * 1024 };

export const SECTION_NAMES: Record<Section, string> = { everyday: "Everyday", birthday: "Birthdays", wedding: "Weddings", graduation: "Graduations", occasion: "Special occasions" };
/** What the list of categories offers, in order. Everything after the occasions is written by the studio. */
export const CATEGORIES = [
  ["community", "Community"], ["birthday", "Birthdays"], ["wedding", "Weddings"], ["graduation", "Graduations"], ["occasion", "Special occasions"],
  ["behind", "Behind Bootey"], ["edition", "Special Editions"], ["tale", "Studio tales"],
] as const;
export type Category = (typeof CATEGORIES)[number][0];
export const isCategory = (v: unknown): v is Category => CATEGORIES.some(([id]) => id === v);
