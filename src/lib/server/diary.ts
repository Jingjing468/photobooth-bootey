/** The diary: stories, letters and reviews. Every read decides here who may see what. */
import { createHash, timingSafeEqual } from "node:crypto";
import sharp from "sharp";
import { LIMITS, OCCASIONS, type Letter, type Review, type Section, type Status, type Story } from "@/lib/diary";
import { all, keepPicture, one, picture, run, together, token } from "./db";

const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export const same = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

type Row = { id: string; view_key: string; owner_hash: string; section: Section; title: string; body: string; name: string; happened_on: string; status: Status; featured: number; created_at: number };
type PhotoRow = { id: string; story_id: string | null; letter_token: string | null; w: number; h: number };

async function views(list: Row[]): Promise<Story[]> {
  if (!list.length) return [];
  const photos = await all<PhotoRow>(`SELECT * FROM photos WHERE story_id IN (${list.map(() => "?").join()}) ORDER BY place`, list.map((r) => r.id));
  return list.map((r) => {
    const key = r.status === "published" ? "" : `?key=${r.view_key}`;
    return { id: r.id, section: r.section, title: r.title, body: r.body, name: r.name, happenedOn: r.happened_on, status: r.status, featured: !!r.featured, createdAt: r.created_at, photos: photos.filter((p) => p.story_id === r.id).map((p) => ({ src: `/api/photos/${p.id}${key}`, w: p.w, h: p.h })) };
  });
}
const view = async (r: Row) => (await views([r]))[0];
const row = (id: string) => one<Row>("SELECT * FROM stories WHERE id = ?", [id]);

/** Pictures are redrawn from scratch: that proves they are pictures, and drops the hidden place and camera details. */
export async function redraw(input: Buffer) {
  const { data, info } = await sharp(input, { limitInputPixels: 60_000_000 }).rotate().resize(1800, 1800, { fit: "inside", withoutEnlargement: true }).flatten({ background: "#fff" }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
type Drawn = Awaited<ReturnType<typeof redraw>>;

/** The pictures go in first, then the page and its list of pictures in one go. */
async function keep(photos: Drawn[], owner: "story_id" | "letter_token", ownerId: string, page: { sql: string; args: (string | number)[] }) {
  const made = photos.map((p) => ({ ...p, id: token(12) }));
  try {
    for (const p of made) await keepPicture(p.id, p.data);
    await together([page, ...made.map((p, i) => ({ sql: `INSERT INTO photos (id, ${owner}, w, h, place) VALUES (?, ?, ?, ?, ?)`, args: [p.id, ownerId, p.w, p.h, i] }))]);
  } catch (e) { await Promise.all(made.map((p) => run("DELETE FROM pictures WHERE id = ?", [p.id]).catch(() => {}))); throw e; }
}
const forget = (owner: "story_id" | "letter_token", table: "stories" | "letters", key: "id" | "token", id: string) => together([
  { sql: `DELETE FROM pictures WHERE id IN (SELECT id FROM photos WHERE ${owner} = ?)`, args: [id] },
  { sql: `DELETE FROM photos WHERE ${owner} = ?`, args: [id] },
  { sql: `DELETE FROM ${table} WHERE ${key} = ?`, args: [id] },
]);

export async function addStory(s: { section: Section; title: string; body: string; name: string; happenedOn: string; share: boolean }, photos: Drawn[]) {
  const id = token(9), key = token(), owner = token(24);
  await keep(photos, "story_id", id, {
    sql: "INSERT INTO stories (id, view_key, owner_hash, section, title, body, name, happened_on, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    args: [id, key, hash(owner), s.section, s.title, s.body, s.name, s.happenedOn, s.share ? "pending" : "private", Date.now()],
  });
  return { id, key, owner };
}

/** A published story is for everybody; any other needs its private link. */
export async function getStory(id: string, key?: string) {
  const r = await row(id);
  return r && (r.status === "published" || (key && same(key, r.view_key))) ? view(r) : null;
}
export async function ownStory(id: string, owner: string) {
  const r = await row(id);
  return r && owner && same(hash(owner), r.owner_hash) ? view(r) : null;
}
/** The owner can always take a page back. Asking to share it puts it in front of the admin again. */
export const setShared = (id: string, share: boolean) =>
  run(share ? "UPDATE stories SET status = 'pending', featured = 0 WHERE id = ? AND status IN ('private', 'declined')" : "UPDATE stories SET status = 'private', featured = 0 WHERE id = ?", [id]);
export const removeStory = (id: string) => forget("story_id", "stories", "id", id);

export async function published({ category, q = "", limit = 60 }: { category?: string; q?: string; limit?: number } = {}) {
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const only = (OCCASIONS as readonly string[]).includes(category ?? "") ? category! : "";
  return views(await all<Row>(`SELECT * FROM stories WHERE status = 'published' AND (? = '' OR section = ?) AND (title LIKE ? ESCAPE '\\' OR body LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\') ORDER BY created_at DESC LIMIT ?`, [only, only, like, like, like, limit]));
}
export async function featured() {
  const r = await one<Row>("SELECT * FROM stories WHERE status = 'published' AND featured = 1");
  return r ? view(r) : null;
}

/** For the admin. Private pages are only counted, never shown. */
export async function desk() {
  const [list, notes, hidden] = await Promise.all([
    all<Row>("SELECT * FROM stories WHERE status != 'private' ORDER BY created_at DESC LIMIT 300").then(views), reviews(),
    one<{ n: number }>("SELECT count(*) AS n FROM stories WHERE status = 'private'"),
  ]);
  return { stories: list, reviews: notes, hidden: hidden!.n };
}
/** The status is checked again here, so a page its owner has just made private can't be published by a stale screen. */
export async function moderate(id: string, action: "publish" | "decline" | "feature" | "unfeature") {
  if (action === "publish") return (await run("UPDATE stories SET status = 'published' WHERE id = ? AND status IN ('pending', 'declined')", [id])) > 0;
  if (action === "decline") return (await run("UPDATE stories SET status = 'declined', featured = 0 WHERE id = ? AND status IN ('pending', 'published')", [id])) > 0;
  if (action === "unfeature") return (await run("UPDATE stories SET featured = 0 WHERE id = ?", [id])) > 0;
  return (await run("UPDATE stories SET featured = (id = ?) WHERE EXISTS (SELECT 1 FROM stories s WHERE s.id = ? AND s.status = 'published')", [id, id])) > 0;
}
export const isPrivate = async (id: string) => (await row(id))?.status === "private";

export async function addLetter(l: { to: string; from: string; body: string }, photo: Drawn | null) {
  const id = token(24), owner = token(24);
  await keep(photo ? [photo] : [], "letter_token", id, { sql: "INSERT INTO letters VALUES (?, ?, ?, ?, ?, ?)", args: [id, hash(owner), l.to, l.from, l.body, Date.now()] });
  return { token: id, owner };
}
const REVIEW = "SELECT id, name, body, hearts, status, created_at AS createdAt FROM reviews";
/** Reviews show straight away. Ones with a link in them are usually adverts, so those wait for the admin. */
const LINK = /https?:|www\.|\b[\w-]+\.(com|net|org|info|xyz|shop|io|me|ru|cn|link|site|online|top|club|biz|vip|ly|gg|kh)\b/i;
export async function addReview(r: { name: string; body: string; hearts: number }) {
  const id = token(9), owner = token(24);
  const status = LINK.test(`${r.name} ${r.body}`) ? "pending" : "published";
  await run("INSERT INTO reviews VALUES (?, ?, ?, ?, ?, ?, ?)", [id, hash(owner), r.name, r.body, r.hearts, status, Date.now()]);
  return { id, owner, status };
}
export const reviews = (status = "") => all<Review>(`${REVIEW} WHERE ? = '' OR status = ? ORDER BY created_at DESC LIMIT 200`, [status, status]);
export const judgeReview = async (id: string, action: "publish" | "decline") => (await run("UPDATE reviews SET status = ? WHERE id = ?", [action === "publish" ? "published" : "declined", id])) > 0;
export const removeReview = async (id: string, owner?: string) =>
  (await (owner === undefined ? run("DELETE FROM reviews WHERE id = ?", [id]) : run("DELETE FROM reviews WHERE id = ? AND owner_hash = ?", [id, hash(owner)]))) > 0;
type LetterRow = { token: string; owner_hash: string; to_name: string; from_name: string; body: string; created_at: number };
const letterRow = (id: string) => one<LetterRow>("SELECT * FROM letters WHERE token = ?", [id]);
export async function getLetter(id: string): Promise<Letter | null> {
  const r = await letterRow(id);
  if (!r) return null;
  const p = await one<PhotoRow>("SELECT * FROM photos WHERE letter_token = ?", [id]);
  return { to: r.to_name, from: r.from_name, body: r.body, createdAt: r.created_at, photo: p ? { src: `/api/photos/${p.id}?key=${id}`, w: p.w, h: p.h } : null };
}
export async function removeLetter(id: string, owner: string) {
  const r = await letterRow(id);
  if (!r || !same(hash(owner), r.owner_hash)) return false;
  await forget("letter_token", "letters", "token", id);
  return true;
}

export async function getPhoto(id: string, key: string) {
  const p = await one<PhotoRow>("SELECT * FROM photos WHERE id = ?", [id]);
  if (!p) return null;
  const story = p.story_id ? await row(p.story_id) : undefined;
  const open = story?.status === "published";
  if (!open && !(key && same(key, story?.view_key ?? p.letter_token ?? token()))) return null;
  return picture(p.id);
}
export { LIMITS };
