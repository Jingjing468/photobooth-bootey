"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { SECTION_NAMES, type Review, type Status, type Story } from "@/lib/diary";
import { useLang } from "@/lib/i18n";
import { ask, json } from "@/lib/mine";
import { Snap, useDay } from "./bits";
import { dontCount } from "@/lib/visits";
import { ShopDesk } from "./Shop";
import { Visitors } from "./Visitors";

type Desk = { stories: Story[]; reviews: Review[]; hidden: number };
const PILES: [Status, string, string][] = [["pending", "Waiting to be read", "Nothing is waiting. You're all caught up."], ["published", "In the diary", "Nothing has been published yet."], ["declined", "Not published", "Nothing here."]];

export function Admin({ ready }: { ready: boolean }) {
  const { t } = useLang();
  const [room, setRoom] = useState<"pages" | "frame" | "sticker" | "visits">("pages");
  const out = useCallback(() => setState("out"), []);
  const [desk, setDesk] = useState<Desk | null>(null), [state, setState] = useState<"loading" | "out" | "in" | "error">("loading"), [note, setNote] = useState(""), [busy, setBusy] = useState(false), [pile, setPile] = useState<Status>("pending");
  const load = useCallback(async () => {
    const r = await ask<Desk>("/api/admin", { cache: "no-store" });
    if (r.data) { setDesk(r.data); setState("in"); dontCount(); } else { setState(r.status === 401 ? "out" : "error"); if (r.status !== 401) setNote(r.error); }
  }, []);
  useEffect(() => { if (ready) load(); }, [ready, load]);
  const enter = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true); setNote("");
    const r = await ask("/api/admin", json("POST", { password: new FormData(e.currentTarget).get("password") }));
    setBusy(false);
    if (r.data) load(); else setNote(r.error!);
  };
  const act = async (id: string, action: string) => {
    setBusy(true); setNote("");
    const r = await ask(`/api/admin/${id}`, action === "delete" ? json("DELETE") : json("POST", { action }));
    await load(); setBusy(false);
    setNote(r.data ? "Done." : r.error!);
  };
  const leave = async () => { await ask("/api/admin", json("DELETE")); setDesk(null); setNote(""); setState("out"); };

  if (!ready) return <main id="main" className="d-page"><h1 className="d-h1">{t("The studio desk")}</h1><p className="d-lead mt-5 max-w-lg">{t("The desk is locked because it has no password yet. Put ADMIN_PASSWORD (at least 8 characters) in the file .env.local, then start the site again.")}</p></main>;
  if (state !== "in" || !desk) return (
    <main id="main" className="d-page"><h1 className="d-h1">{t("The studio desk")}</h1>
      {state === "loading" ? <p role="status" className="d-lead mt-5">{t("Opening the diary…")}</p> : state === "error" ? <button className="d-btn mt-6" onClick={() => { setNote(""); setState("loading"); load(); }}>{t("Try again")}</button>
        : <form onSubmit={enter} className="mt-8 max-w-sm"><label className="d-label">{t("Password")}<input name="password" type="password" required autoComplete="current-password" className="d-line" /></label><button className="d-btn mt-6" disabled={busy}>{t("Sign in")}</button></form>}
      {note && <p role="alert" className="d-error mt-4">{t(note)}</p>}
    </main>);
  const [, , empty] = PILES.find(([id]) => id === pile)!, list = desk.stories.filter((s) => s.status === pile), notes = desk.reviews.filter((r) => r.status === pile);
  return (
    <main id="main" className="d-page d-page-wide">
      <div className="flex flex-wrap items-baseline justify-between gap-4"><h1 className="d-h1">{t("The studio desk")}</h1><button className="d-link" onClick={leave}>{t("Sign out")}</button></div>
      <nav aria-label={t("The studio desk")} className="rooms">{([["pages", "Stories and reviews"], ["frame", "Frames"], ["sticker", "Stickers and emoji"], ["visits", "Visitors"]] as const).map(([id, name]) => <button key={id} aria-pressed={room === id} onClick={() => setRoom(id)}>{t(name)}</button>)}</nav>
      {room === "visits" ? <Visitors onOut={out} /> : room !== "pages" ? <ShopDesk key={room} kind={room} onOut={out} /> : <>
      <p className="d-small mt-3">{t("Private pages, which nobody here can open: {n}", { n: desk.hidden })}</p>
      <div className="mast-index !mt-7"><ul className="flex flex-wrap gap-x-7">{PILES.map(([id, name]) => <li key={id}><button aria-pressed={pile === id} className="pile" onClick={() => setPile(id)}>{t(name)} ({[...desk.stories, ...desk.reviews].filter((s) => s.status === id).length})</button></li>)}</ul></div>
      <p role="status" className="d-small mt-4 min-h-6">{t(note)}</p>
      {list.length + notes.length ? <ul>{notes.map((r) => <Note key={r.id} r={r} busy={busy} act={act} />)}{list.map((s) => <Item key={s.id} s={s} busy={busy} act={act} />)}</ul> : <p className="d-lead mt-6">{t(empty)}</p>}
      </>}
    </main>
  );
}
function Note({ r, busy, act }: { r: Review; busy: boolean; act: (id: string, action: string) => void }) {
  const { t } = useLang();
  const day = useDay();
  const [sure, setSure] = useState(false);
  return (
    <li className="desk-row"><div className="min-w-0">
      <h2 className="d-h3 break-words">{t("Review")}: {r.name || t("No name")}</h2>
      <p className="d-small mt-1">{t("{n} out of 5 hearts", { n: r.hearts })}, {day(r.createdAt)}</p>
      <p className="mt-3 whitespace-pre-wrap break-words">{r.body}</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        {r.status !== "published" && <button className="d-btn" disabled={busy} onClick={() => act(`reviews/${r.id}`, "publish")}>{t("Publish")}</button>}
        {r.status !== "declined" && <button className="d-link" disabled={busy} onClick={() => act(`reviews/${r.id}`, "decline")}>{t(r.status === "published" ? "Take it down" : "Don't publish")}</button>}
        <button className="d-link" disabled={busy} onBlur={() => setSure(false)} onClick={() => (sure ? act(`reviews/${r.id}`, "delete") : setSure(true))}>{t(sure ? "Yes, delete it for good" : "Delete")}</button>
      </div></div></li>
  );
}
function Item({ s, busy, act }: { s: Story; busy: boolean; act: (id: string, action: string) => void }) {
  const { t } = useLang();
  const day = useDay();
  const [sure, setSure] = useState(false);
  const b = (action: string, label: string, main = false) => <button className={main ? "d-btn" : "d-link"} disabled={busy} onClick={() => act(s.id, action)}>{t(label)}</button>;
  return (
    <li className="desk-row">
      {s.photos.length > 0 && <div className="desk-photos">{s.photos.map((p, i) => <a key={p.src} href={p.src} target="_blank" rel="noreferrer"><Snap photo={p} alt={t("Photo {n} from “{title}”", { n: i + 1, title: s.title })} /></a>)}</div>}
      <div className="min-w-0"><h2 className="d-h3 break-words">{s.title}</h2><p className="d-small mt-1">{[t(SECTION_NAMES[s.section]), s.name, day(s.createdAt), s.featured && t("Featured story")].filter(Boolean).join(", ")}</p>
        <p className="mt-3 whitespace-pre-wrap break-words">{s.body}</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
          {s.status !== "published" && b("publish", "Publish", true)}{s.status === "published" && (s.featured ? b("unfeature", "Stop featuring") : b("feature", "Feature it"))}{s.status !== "declined" && b("decline", s.status === "published" ? "Take it down" : "Don't publish")}
          <button className="d-link" disabled={busy} onBlur={() => setSure(false)} onClick={() => (sure ? act(s.id, "delete") : setSure(true))}>{t(sure ? "Yes, delete it for good" : "Delete")}</button>
        </div></div>
    </li>
  );
}
