/**
 * Everything the site keeps is in one database, pictures included.
 * Online that is Turso (TURSO_DATABASE_URL and TURSO_AUTH_TOKEN). Without those it is a file in `data/`, or wherever DIARY_DATA points.
 */
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { createClient, type Client, type InArgs, type InStatement } from "@libsql/client";

const TABLES = [
  `CREATE TABLE IF NOT EXISTS stories (id TEXT PRIMARY KEY, view_key TEXT NOT NULL, owner_hash TEXT NOT NULL, section TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL,
    name TEXT NOT NULL, happened_on TEXT NOT NULL, status TEXT NOT NULL, featured INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)`,
  "CREATE INDEX IF NOT EXISTS by_status ON stories (status, created_at)",
  "CREATE TABLE IF NOT EXISTS letters (token TEXT PRIMARY KEY, owner_hash TEXT NOT NULL, to_name TEXT NOT NULL, from_name TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL)",
  `CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, story_id TEXT REFERENCES stories(id) ON DELETE CASCADE, letter_token TEXT REFERENCES letters(token) ON DELETE CASCADE,
    w INTEGER NOT NULL, h INTEGER NOT NULL, place INTEGER NOT NULL)`,
  "CREATE INDEX IF NOT EXISTS by_story ON photos (story_id)",
  "CREATE INDEX IF NOT EXISTS by_letter ON photos (letter_token)",
  "CREATE TABLE IF NOT EXISTS reviews (id TEXT PRIMARY KEY, owner_hash TEXT NOT NULL, name TEXT NOT NULL, body TEXT NOT NULL, hearts INTEGER NOT NULL, status TEXT NOT NULL, created_at INTEGER NOT NULL)",
  `CREATE TABLE IF NOT EXISTS pieces (kind TEXT NOT NULL, id TEXT NOT NULL, made INTEGER NOT NULL, hidden INTEGER NOT NULL, name TEXT NOT NULL, "group" TEXT NOT NULL, w INTEGER NOT NULL, h INTEGER NOT NULL, slots TEXT NOT NULL, rev INTEGER NOT NULL, UNIQUE (kind, id))`,
  "CREATE TABLE IF NOT EXISTS pictures (id TEXT PRIMARY KEY, data BLOB NOT NULL)",
  "CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS visits (day TEXT NOT NULL, who TEXT NOT NULL, last INTEGER NOT NULL, shoots INTEGER NOT NULL DEFAULT 0, kept INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, who)) WITHOUT ROWID",
  "CREATE TABLE IF NOT EXISTS tries (who TEXT NOT NULL, at INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS by_who ON tries (who, at)",
];

async function open() {
  const url = process.env.TURSO_DATABASE_URL;
  let c: Client;
  if (url) c = createClient({ url: url.replace(/^libsql:/, "https:"), authToken: process.env.TURSO_AUTH_TOKEN });
  else {
    if (process.env.VERCEL) throw new Error("No database is connected. Add Turso to this project in Vercel (Storage), then deploy again.");
    const folder = path.resolve(/* turbopackIgnore: true */ process.env.DIARY_DATA || path.join(process.cwd(), "data"));
    mkdirSync(folder, { recursive: true });
    c = createClient({ url: `file:${path.join(folder, "diary.sqlite")}`, timeout: 4000 });
    await c.execute("PRAGMA journal_mode = WAL");
  }
  await c.batch(TABLES, "write");
  return c;
}
let handle: Promise<Client> | undefined;
/** Opened the first time it is needed; when that fails, the next visitor tries again. */
const db = () => (handle ??= open().catch((e) => { handle = undefined; throw e; }));

export async function all<T>(sql: string, args: InArgs = []): Promise<T[]> {
  const r = await (await db()).execute({ sql, args });
  return r.rows.map((row) => Object.fromEntries(r.columns.map((c, i) => [c, row[i]])) as T);
}
export const one = async <T>(sql: string, args: InArgs = []) => (await all<T>(sql, args))[0] as T | undefined;
/** How many rows it changed. */
export const run = async (sql: string, args: InArgs = []) => (await (await db()).execute({ sql, args })).rowsAffected;
/** All of them, or none. */
export const together = async (list: InStatement[]) => { await (await db()).batch(list, "write"); };

export const token = (bytes = 18) => randomBytes(bytes).toString("base64url");
export const keepPicture = (id: string, data: Buffer) => run("INSERT INTO pictures VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET data = excluded.data", [id, new Uint8Array(data)]);
export const picture = async (id: string) => { const r = await one<{ data: ArrayBuffer }>("SELECT data FROM pictures WHERE id = ?", [id]); return r ? new Uint8Array(r.data) : null; };

let known = "";
/** A random secret made once, used to sign the admin's session and to scramble numbers. */
export async function secret() {
  if (known) return known;
  await run("INSERT OR IGNORE INTO settings VALUES ('secret', ?)", [token(32)]);
  return (known = (await one<{ value: string }>("SELECT value FROM settings WHERE key = 'secret'"))!.value);
}
