/**
 * Where the diary keeps its pages: one SQLite file and a folder of pictures, both in `data/`
 * (or wherever DIARY_DATA points). Every read decides here who may see what.
 */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import sharp from "sharp";
import { LIMITS, OCCASIONS, type Letter, type Review, type Section, type Status, type Story } from "@/lib/diary";

export const root = () => path.resolve(/* turbopackIgnore: true */ process.env.DIARY_DATA || path.join(process.cwd(), "data"));
const file = (id: string) => path.join(root(), "photos", `${id}.webp`);

let handle: DatabaseSync | undefined;
export function db() {
  if (handle) return handle;
  mkdirSync(path.join(root(), "photos"), { recursive: true });
  const d = new DatabaseSync(path.join(root(), "diary.sqlite"));
  d.exec(`
    PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;
    CREATE TABLE IF NOT EXISTS stories (id TEXT PRIMARY KEY, view_key TEXT NOT NULL, owner_hash TEXT NOT NULL, section TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL,
      name TEXT NOT NULL, happened_on TEXT NOT NULL, status TEXT NOT NULL, featured INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS by_status ON stories (status, created_at);
    CREATE TABLE IF NOT EXISTS letters (token TEXT PRIMARY KEY, owner_hash TEXT NOT NULL, to_name TEXT NOT NULL, from_name TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, story_id TEXT REFERENCES stories(id) ON DELETE CASCADE, letter_token TEXT REFERENCES letters(token) ON DELETE CASCADE,
      w INTEGER NOT NULL, h INTEGER NOT NULL, place INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS reviews (id TEXT PRIMARY KEY, owner_hash TEXT NOT NULL, name TEXT NOT NULL, body TEXT NOT NULL, hearts INTEGER NOT NULL, status TEXT NOT NULL, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS pieces (kind TEXT NOT NULL, id TEXT NOT NULL, made INTEGER NOT NULL, hidden INTEGER NOT NULL, name TEXT NOT NULL, "group" TEXT NOT NULL, w INTEGER NOT NULL, h INTEGER NOT NULL, slots TEXT NOT NULL, rev INTEGER NOT NULL, UNIQUE (kind, id));
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  `);
  return (handle = d);
}

export const token = (bytes = 18) => randomBytes(bytes).toString("base64url");
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export const same = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

/** A random secret made once, used to sign the admin's session. */
export function secret() {
  db().prepare("INSERT OR IGNORE INTO settings VALUES ('secret', ?)").run(token(32));
  return (db().prepare("SELECT value FROM settings WHERE key = 'secret'").get() as { value: string }).value;
}

type Row = { id: string; view_key: string; owner_hash: string; section: Section; title: string; body: string; name: string; happened_on: string; status: Status; featured: number; created_at: number };
type PhotoRow = { id: string; story_id: string | null; letter_token: string | null; w: number; h: number };

function view(r: Row): Story {
  const key = r.status === "published" ? "" : `?key=${r.view_key}`;
  const photos = db().prepare("SELECT * FROM photos WHERE story_id = ? ORDER BY place").all(r.id) as unknown as PhotoRow[];
  return { id: r.id, section: r.section, title: r.title, body: r.body, name: r.name, happenedOn: r.happened_on, status: r.status, featured: !!r.featured, createdAt: r.created_at, photos: photos.map((p) => ({ src: `/api/photos/${p.id}${key}`, w: p.w, h: p.h })) };
}
const row = (id: string) => db().prepare("SELECT * FROM stories WHERE id = ?").get(id) as Row | undefined;

/** Pictures are redrawn from scratch: that proves they are pictures, and drops the hidden place and camera details. */
export async function redraw(input: Buffer) {
  const { data, info } = await sharp(input, { limitInputPixels: 60_000_000 }).rotate().resize(1800, 1800, { fit: "inside", withoutEnlargement: true }).flatten({ background: "#fff" }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
type Drawn = Awaited<ReturnType<typeof redraw>>;

async function keep(photos: Drawn[], owner: "story_id" | "letter_token", ownerId: string, insert: () => void) {
  const made = photos.map((p) => ({ ...p, id: token(12) }));
  const d = db();
  try {
    await Promise.all(made.map((p) => writeFile(file(p.id), p.data)));
    d.exec("BEGIN IMMEDIATE");
    try {
      insert();
      made.forEach((p, i) => d.prepare(`INSERT INTO photos (id, ${owner}, w, h, place) VALUES (?, ?, ?, ?, ?)`).run(p.id, ownerId, p.w, p.h, i));
      d.exec("COMMIT");
    } catch (e) { d.exec("ROLLBACK"); throw e; }
  } catch (e) { await Promise.all(made.map((p) => rm(file(p.id), { force: true }))); throw e; }
}

export async function addStory(s: { section: Section; title: string; body: string; name: string; happenedOn: string; share: boolean }, photos: Drawn[]) {
  const id = token(9), key = token(), owner = token(24);
  await keep(photos, "story_id", id, () => {
    db().prepare("INSERT INTO stories (id, view_key, owner_hash, section, title, body, name, happened_on, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .run(id, key, hash(owner), s.section, s.title, s.body, s.name, s.happenedOn, s.share ? "pending" : "private", Date.now());
  });
  return { id, key, owner };
}

/** A published story is for everybody; any other needs its private link. */
export function getStory(id: string, key?: string) {
  const r = row(id);
  return r && (r.status === "published" || (key && same(key, r.view_key))) ? view(r) : null;
}
export function ownStory(id: string, owner: string) {
  const r = row(id);
  return r && owner && same(hash(owner), r.owner_hash) ? view(r) : null;
}
/** The owner can always take a page back. Asking to share it puts it in front of the admin again. */
export function setShared(id: string, share: boolean) {
  db().prepare(share ? "UPDATE stories SET status = 'pending', featured = 0 WHERE id = ? AND status IN ('private', 'declined')" : "UPDATE stories SET status = 'private', featured = 0 WHERE id = ?").run(id);
}
export async function removeStory(id: string) {
  const photos = db().prepare("SELECT id FROM photos WHERE story_id = ?").all(id) as { id: string }[];
  db().prepare("DELETE FROM stories WHERE id = ?").run(id);
  await Promise.all(photos.map((p) => rm(file(p.id), { force: true })));
}

export function published({ category, q = "", limit = 60 }: { category?: string; q?: string; limit?: number } = {}) {
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const only = (OCCASIONS as readonly string[]).includes(category ?? "") ? category! : "";
  return (db().prepare(`SELECT * FROM stories WHERE status = 'published' AND (? = '' OR section = ?) AND (title LIKE ? ESCAPE '\\' OR body LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\') ORDER BY created_at DESC LIMIT ?`)
    .all(only, only, like, like, like, limit) as unknown as Row[]).map(view);
}
export function featured() {
  const r = db().prepare("SELECT * FROM stories WHERE status = 'published' AND featured = 1").get() as Row | undefined;
  return r ? view(r) : null;
}

/** For the admin. Private pages are only counted, never shown. */
export function desk() {
  const list = (db().prepare("SELECT * FROM stories WHERE status != 'private' ORDER BY created_at DESC LIMIT 300").all() as unknown as Row[]).map(view);
  return { stories: list, reviews: reviews(), hidden: (db().prepare("SELECT count(*) AS n FROM stories WHERE status = 'private'").get() as { n: number }).n };
}
/** The status is checked again here, so a page its owner has just made private can't be published by a stale screen. */
export function moderate(id: string, action: "publish" | "decline" | "feature" | "unfeature") {
  const d = db();
  if (action === "publish") return d.prepare("UPDATE stories SET status = 'published' WHERE id = ? AND status IN ('pending', 'declined')").run(id).changes > 0;
  if (action === "decline") return d.prepare("UPDATE stories SET status = 'declined', featured = 0 WHERE id = ? AND status IN ('pending', 'published')").run(id).changes > 0;
  if (action === "unfeature") return d.prepare("UPDATE stories SET featured = 0 WHERE id = ?").run(id).changes > 0;
  if (row(id)?.status !== "published") return false;
  d.prepare("UPDATE stories SET featured = (id = ?)").run(id);
  return true;
}
export const isPrivate = (id: string) => row(id)?.status === "private";

export async function addLetter(l: { to: string; from: string; body: string }, photo: Drawn | null) {
  const id = token(24), owner = token(24);
  await keep(photo ? [photo] : [], "letter_token", id, () => { db().prepare("INSERT INTO letters VALUES (?, ?, ?, ?, ?, ?)").run(id, hash(owner), l.to, l.from, l.body, Date.now()); });
  return { token: id, owner };
}
const REVIEW = "SELECT id, name, body, hearts, status, created_at AS createdAt FROM reviews";
/** Reviews show straight away. Ones with a link in them are usually adverts, so those wait for the admin. */
const LINK = /https?:|www\.|\b[\w-]+\.(com|net|org|info|xyz|shop|io|me|ru|cn|link|site|online|top|club|biz|vip|ly|gg|kh)\b/i;
export function addReview(r: { name: string; body: string; hearts: number }) {
  const id = token(9), owner = token(24);
  const status = LINK.test(`${r.name} ${r.body}`) ? "pending" : "published";
  db().prepare("INSERT INTO reviews VALUES (?, ?, ?, ?, ?, ?, ?)").run(id, hash(owner), r.name, r.body, r.hearts, status, Date.now());
  return { id, owner, status };
}
export const reviews = (status = "") => (db().prepare(`${REVIEW} WHERE ? = '' OR status = ? ORDER BY created_at DESC LIMIT 200`).all(status, status) as unknown as Review[]).map((r) => ({ ...r }));
export const judgeReview = (id: string, action: "publish" | "decline") => db().prepare("UPDATE reviews SET status = ? WHERE id = ?").run(action === "publish" ? "published" : "declined", id).changes > 0;
export function removeReview(id: string, owner?: string) {
  if (owner === undefined) return db().prepare("DELETE FROM reviews WHERE id = ?").run(id).changes > 0;
  return db().prepare("DELETE FROM reviews WHERE id = ? AND owner_hash = ?").run(id, hash(owner)).changes > 0;
}
type LetterRow = { token: string; owner_hash: string; to_name: string; from_name: string; body: string; created_at: number };
const letterRow = (id: string) => db().prepare("SELECT * FROM letters WHERE token = ?").get(id) as LetterRow | undefined;
export function getLetter(id: string): Letter | null {
  const r = letterRow(id);
  if (!r) return null;
  const p = db().prepare("SELECT * FROM photos WHERE letter_token = ?").get(id) as PhotoRow | undefined;
  return { to: r.to_name, from: r.from_name, body: r.body, createdAt: r.created_at, photo: p ? { src: `/api/photos/${p.id}?key=${id}`, w: p.w, h: p.h } : null };
}
export async function removeLetter(id: string, owner: string) {
  const r = letterRow(id);
  if (!r || !same(hash(owner), r.owner_hash)) return false;
  const photos = db().prepare("SELECT id FROM photos WHERE letter_token = ?").all(id) as { id: string }[];
  db().prepare("DELETE FROM letters WHERE token = ?").run(id);
  await Promise.all(photos.map((p) => rm(file(p.id), { force: true })));
  return true;
}

export async function getPhoto(id: string, key: string) {
  const p = db().prepare("SELECT * FROM photos WHERE id = ?").get(id) as PhotoRow | undefined;
  if (!p) return null;
  const story = p.story_id ? row(p.story_id) : undefined;
  const open = story?.status === "published";
  if (!open && !(key && same(key, story?.view_key ?? p.letter_token ?? token()))) return null;
  return readFile(file(p.id)).catch(() => null);
}
export { LIMITS };
