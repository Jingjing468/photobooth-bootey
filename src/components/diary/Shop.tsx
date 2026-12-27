"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent, type ReactNode } from "react";
import { LayoutPaper } from "@/components/studio/LayoutPaper";
import { cutAt, cutBox, dropBackground, hasHoles, open, png, trim, windowsOf } from "@/lib/cutout";
import { useLang } from "@/lib/i18n";
import type { Slot } from "@/lib/layouts";
import { ask, json } from "@/lib/mine";
import { openShop, PIECE, pieceUrl, type Kind, type Piece } from "@/lib/shop";
import { GROUPS } from "@/lib/stickers";

const TABS = [["frames", "Frames"], ["khmer", "Khmer"]] as const;
type Say = (text: string) => void;

/** The admin's shelf of frames or stickers: add, rename, hide, delete. */
export function ShopDesk({ kind, onOut }: { kind: Kind; onOut: () => void }) {
  const { t } = useLang();
  const [pieces, setPieces] = useState<Piece[] | null>(null), [note, setNote] = useState(""), [busy, setBusy] = useState(false), [edit, setEdit] = useState<Piece | null>(null);
  const load = useCallback(async () => {
    const r = await ask<{ pieces: Piece[] }>("/api/admin/shop", { cache: "no-store" });
    if (r.data) setPieces(r.data.pieces); else if (r.status === 401) onOut(); else setNote(r.error);
  }, [onOut]);
  useEffect(() => { load(); }, [load]);
  const act = async (id: string, init: RequestInit) => {
    setBusy(true); setNote("");
    const r = await ask(`/api/admin/shop/${id}?kind=${kind}`, init);
    await load(); setBusy(false); setNote(r.data ? "Done." : r.error!);
  };
  const saved = async (text: string) => { setEdit(null); await load(); setNote(text); };
  const shop = useMemo(() => pieces && openShop(pieces, true), [pieces]);
  if (!shop || !pieces) return <div className="mt-6">{note ? <><p role="alert" className="d-error">{t(note)}</p><button className="d-btn mt-4" onClick={() => { setNote(""); load(); }}>{t("Try again")}</button></> : <p role="status">{t("Opening the diary…")}</p>}</div>;
  const row = (id: string) => pieces.find((p) => p.kind === kind && p.id === id);
  const shelves: [string, { id: string; name: string; art: ReactNode }[]][] = kind === "frame"
    ? TABS.map(([id, name]) => [name, shop[id].map((l) => ({ id: l.id, name: l.name, art: <LayoutPaper small layout={l} /> }))])
    : GROUPS.map(([id, name]) => [name, shop.stickers.filter((s) => s.group === id).map((s) => ({ id: s.id, name: s.name, art: <img src={s.src} alt="" loading="lazy" /> }))]);
  return (
    <div className="mt-8">
      {kind === "frame" ? <FrameMaker key={edit ? `${edit.id}${edit.rev}` : "new"} edit={edit} onDone={saved} onCancel={() => setEdit(null)} /> : <StickerMaker onDone={saved} />}
      <p role="status" className="d-small mt-8 min-h-6">{t(note)}</p>
      {shelves.filter(([, list]) => list.length).map(([name, list]) => (
        <section key={name} className="mt-8"><h2 className="d-h3">{t(name)}</h2>
          <ul className={`shelf shelf-${kind}`}>{list.map((x) => <Thing key={x.id} {...x} piece={row(x.id)} busy={busy} act={act} onEdit={kind === "frame" && row(x.id)?.made ? () => { setEdit(row(x.id)!); scrollTo({ top: 0, behavior: "smooth" }); } : undefined} />)}</ul></section>
      ))}
    </div>
  );
}

function Thing({ id, name, art, piece, busy, act, onEdit }: { id: string; name: string; art: ReactNode; piece?: Piece; busy: boolean; act: (id: string, init: RequestInit) => void; onEdit?: () => void }) {
  const { t } = useLang();
  const [sure, setSure] = useState(false);
  const hidden = !!piece?.hidden;
  const rename = (v: string) => { if (v.trim() !== name) act(id, json("PATCH", { name: v })); };
  return (
    <li data-hidden={hidden || undefined}>
      <span className="shelf-art">{art}</span>
      <input key={name} defaultValue={name} maxLength={PIECE.name} aria-label={t("Name of {name}", { name: t(name) })} disabled={busy} className="shelf-name" onBlur={(e) => rename(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
      <span className="shelf-acts">
        <button disabled={busy} aria-label={`${t(hidden ? "Show" : "Hide")}: ${t(name)}`} onClick={() => act(id, json("PATCH", { hidden: !hidden }))}>{t(hidden ? "Show" : "Hide")}</button>
        {onEdit && <button disabled={busy} aria-label={`${t("Edit")}: ${name}`} onClick={onEdit}>{t("Edit")}</button>}
        {piece?.made && <button disabled={busy} aria-label={`${t("Delete")}: ${name}`} onBlur={() => setSure(false)} onClick={() => (sure ? act(id, json("DELETE")) : setSure(true))}>{t(sure ? "Really delete?" : "Delete")}</button>}
      </span>
    </li>
  );
}

const send = (kind: Kind, blob: Blob, name: string, group: string, more: Record<string, string> = {}) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ kind, name, group, ...more })) f.append(k, v);
  f.append("photo", blob, "picture.png");
  return ask<{ id: string }>("/api/admin/shop", { method: "POST", body: f });
};
const Pick = ({ label, many, onFiles }: { label: string; many?: boolean; onFiles: (f: File[]) => void }) => <label className="d-link pick-file">{label}<input type="file" accept="image/png,image/webp,image/jpeg" multiple={many} className="sr-only" onChange={(e) => { onFiles([...(e.target.files ?? [])]); e.target.value = ""; }} /></label>;
const tidy = (file: string) => file.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim().slice(0, PIECE.name);

/** Put in a picture, tap its photo windows, save. */
function FrameMaker({ edit, onDone, onCancel }: { edit: Piece | null; onDone: Say; onCancel: () => void }) {
  const { t } = useLang();
  const canvas = useRef<HTMLCanvasElement>(null), steps = useRef<ImageData[]>([]), from = useRef<{ x: number; y: number } | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null), [slots, setSlots] = useState<Slot[]>([]), [undo, setUndo] = useState(0);
  const [tool, setTool] = useState<"tap" | "box">("tap"), [reach, setReach] = useState(24), [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [name, setName] = useState(edit?.name ?? ""), [group, setGroup] = useState(edit?.group ?? "frames"), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const ctx = () => canvas.current!.getContext("2d", { willReadFrequently: true })!;
  const show = (img: ImageData) => { const c = canvas.current!; c.width = img.width; c.height = img.height; ctx().putImageData(img, 0, 0); setSize({ w: img.width, h: img.height }); setSlots(windowsOf(img)); };

  const start = useCallback(async (src: Blob | string, title?: string) => {
    setBusy(true); setNote("");
    try {
      const c = await open(src, 2000), img = c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
      steps.current = []; setUndo(0); show(img);
      if (title) setName((n) => n || title);
      setNote(hasHoles(img) ? "" : "This picture has no see-through windows yet. Tap each place where a photo should go.");
    } catch { setNote("One of those files couldn't be opened as a photo. Try a JPG or PNG."); }
    setBusy(false);
  }, []);
  useEffect(() => { if (edit) start(pieceUrl(edit)); }, [edit, start]);

  const at = (e: PointerEvent) => { const r = canvas.current!.getBoundingClientRect(), c = canvas.current!; return { x: Math.max(0, Math.min(c.width - 1, Math.round(((e.clientX - r.left) / r.width) * c.width))), y: Math.max(0, Math.min(c.height - 1, Math.round(((e.clientY - r.top) / r.height) * c.height))) }; };
  const cut = (work: (img: ImageData) => boolean) => {
    const c = canvas.current!, before = ctx().getImageData(0, 0, c.width, c.height), img = new ImageData(new Uint8ClampedArray(before.data), c.width, c.height);
    if (!work(img)) return setNote("There was nothing to cut there. Try the middle of a window, or draw a box.");
    steps.current = [...steps.current.slice(-9), before]; setUndo(steps.current.length); setNote(""); show(img);
  };
  const down = (e: PointerEvent<HTMLElement>) => { if (e.button) return; const p = at(e); if (tool === "tap") return cut((img) => cutAt(img, p.x, p.y, reach)); e.currentTarget.setPointerCapture(e.pointerId); from.current = p; setBox({ ...p, w: 0, h: 0 }); };
  const move = (e: PointerEvent) => { const a = from.current; if (!a) return; const p = at(e); setBox({ x: Math.min(a.x, p.x), y: Math.min(a.y, p.y), w: Math.abs(p.x - a.x), h: Math.abs(p.y - a.y) }); };
  const up = () => { const b = box; from.current = null; setBox(null); if (b && b.w > 12 && b.h > 12) cut((img) => { cutBox(img, { x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h }); return true; }); };
  const back = () => { const img = steps.current.pop(); if (img) { setUndo(steps.current.length); setNote(""); show(img); } };
  const save = async (e: FormEvent) => {
    e.preventDefault(); setNote("");
    if (!slots.length) return setNote("The frame needs at least one photo window.");
    setBusy(true);
    const r = await send("frame", await png(canvas.current!), name, group, { slots: JSON.stringify(slots), ...(edit && { id: edit.id }) });
    setBusy(false);
    if (r.data) { setSize(null); setName(""); onDone(edit ? "Saved. The frame is updated." : "Added! It's in the photobooth now."); } else setNote(r.error);
  };
  return (
    <form onSubmit={save} className="maker">
      <h2 className="d-h3">{t(edit ? "Edit this frame" : "Add a frame")}</h2>
      <p className="d-small mt-1 max-w-xl">{t("Use a picture you made or are allowed to use. PNG pictures with see-through windows work right away.")}</p>
      <div className="mt-2 flex flex-wrap gap-x-7"><Pick label={t(size ? "Choose another picture" : "Choose a picture")} onFiles={([f]) => f && start(f, tidy(f.name))} />{edit && <button type="button" className="d-link" onClick={onCancel}>{t("Cancel")}</button>}</div>
      <div className="maker-work" hidden={!size}>
        <div>
          <div className="maker-board" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { from.current = null; setBox(null); }}>
            <canvas ref={canvas} aria-label={t("Your frame. Tap a window to cut it out.")} role="img" />
            {size && <svg viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden>
              {slots.map((s, i) => { const x = s.x * size.w, y = s.y * size.h, w = s.w * size.w, h = s.h * size.w; return <g key={i} transform={`rotate(${s.r ?? 0} ${x + w / 2} ${y + h / 2})`}><rect x={x} y={y} width={w} height={h} fill="none" stroke="#d85c86" strokeWidth={size.w * 0.008} strokeDasharray={`${size.w * 0.02}`} /><circle cx={x + w / 2} cy={y + h / 2} r={size.w * 0.05} fill="#8e1f2f" /><text x={x + w / 2} y={y + h / 2} dy=".35em" textAnchor="middle" fontSize={size.w * 0.055} fontWeight="700" fill="#fff">{i + 1}</text></g>; })}
              {box && <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="rgb(216 92 134 / .3)" stroke="#8e1f2f" strokeWidth={size.w * 0.006} />}
            </svg>}
          </div>
        </div>
        <div className="grid content-start gap-6">
          <fieldset><legend className="d-label">{t("Cut the photo windows")}</legend>
            <label className="choice"><input type="radio" name="tool" checked={tool === "tap"} onChange={() => setTool("tap")} /><span>{t("Tap a window with one plain colour")}</span></label>
            <label className="choice"><input type="radio" name="tool" checked={tool === "box"} onChange={() => setTool("box")} /><span>{t("Draw a box over a window")}</span></label>
            {tool === "tap" && <label className="d-small mt-1 block">{t("How much to cut")}<input type="range" min={4} max={70} value={reach} onChange={(e) => setReach(+e.target.value)} className="mt-1 block w-full max-w-xs accent-accent" /></label>}
            <button type="button" className="d-link" disabled={!undo} onClick={back}>{t("Undo")}</button>
          </fieldset>
          <p role="status">{t(slots.length === 1 ? "1 photo window found" : "{n} photo windows found", { n: slots.length })}</p>
          <label className="d-label">{t("Name")}<input value={name} onChange={(e) => setName(e.target.value)} required maxLength={PIECE.name} className="d-line" /></label>
          <fieldset><legend className="d-label">{t("Where to show it")}</legend><div className="flex flex-wrap gap-x-7">{TABS.map(([id, n]) => <label key={id} className="choice"><input type="radio" name="group" checked={group === id} onChange={() => setGroup(id)} /><span>{t(n)}</span></label>)}</div></fieldset>
          <button className="d-btn justify-self-start" disabled={busy}>{t(busy ? "Saving…" : edit ? "Save changes" : "Add to the photobooth")}</button>
        </div>
      </div>
      {note && <p role="alert" className="mt-4 font-bold text-accent">{t(note)}</p>}
    </form>
  );
}

type Draft = { key: number; name: string; group: string; url: string; blob: Blob; plain?: HTMLCanvasElement; bare: boolean };
let serial = 0;

function StickerMaker({ onDone }: { onDone: Say }) {
  const { t } = useLang();
  const [drafts, setDrafts] = useState<Draft[]>([]), [emoji, setEmoji] = useState(""), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const all = useRef(drafts); all.current = drafts;
  useEffect(() => () => all.current.forEach((d) => URL.revokeObjectURL(d.url)), []);
  const change = (key: number, p: Partial<Draft>) => setDrafts((l) => l.map((d) => (d.key === key ? { ...d, ...p } : d)));
  const drop = (key: number) => setDrafts((l) => l.filter((d) => { if (d.key === key) URL.revokeObjectURL(d.url); return d.key !== key; }));
  const paint = async (c: HTMLCanvasElement, bare: boolean) => {
    const w = document.createElement("canvas"); w.width = c.width; w.height = c.height;
    const g = w.getContext("2d", { willReadFrequently: true })!; g.drawImage(c, 0, 0);
    if (bare) { const img = g.getImageData(0, 0, w.width, w.height); dropBackground(img); g.putImageData(img, 0, 0); }
    const done = trim(w);
    if (!done) return null;
    const blob = await png(done); return { blob, url: URL.createObjectURL(blob) };
  };
  const add = async (files: File[]) => {
    setNote("");
    for (const f of files.slice(0, 20)) {
      try {
        const c = await open(f, 900), bare = !hasHoles(c.getContext("2d")!.getImageData(0, 0, c.width, c.height)), made = (await paint(c, bare)) ?? (await paint(c, false));
        if (made) setDrafts((l) => [...l, { key: ++serial, name: tidy(f.name), group: "cool", ...made, plain: bare ? c : undefined, bare }]);
      } catch { setNote("One of those files couldn't be opened as a photo. Try a JPG or PNG."); }
    }
  };
  const addEmoji = async () => {
    const parts = [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(emoji)].map((s) => s.segment).filter((s) => /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(s)).slice(0, 20);
    if (!parts.length) return setNote("Type or paste an emoji first.");
    setNote("");
    for (const e of parts) {
      const c = document.createElement("canvas"); c.width = c.height = 560;
      const g = c.getContext("2d")!; g.font = "400px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e, 280, 300);
      const made = await paint(c, false);
      if (made) setDrafts((l) => [...l, { key: ++serial, name: e, group: "emoji", ...made, bare: false }]);
    }
    setEmoji("");
  };
  const background = async (d: Draft) => { const made = await paint(d.plain!, !d.bare); if (!made) return; URL.revokeObjectURL(d.url); change(d.key, { ...made, bare: !d.bare }); };
  const save = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setNote("");
    let n = 0;
    for (const d of drafts) { const r = await send("sticker", d.blob, d.name, d.group); if (!r.data) { setNote(r.error); break; } drop(d.key); n++; }
    setBusy(false);
    if (n) onDone("Added! It's in the photobooth now.");
  };
  return (
    <div className="maker">
      <h2 className="d-h3">{t("Add stickers or emoji")}</h2>
      <p className="d-small mt-1 max-w-xl">{t("Use pictures you made or are allowed to use. You can choose many at once.")}</p>
      <div className="mt-3 flex flex-wrap items-end gap-x-10 gap-y-3">
        <Pick label={t("Choose pictures")} many onFiles={add} />
        <form onSubmit={(e) => { e.preventDefault(); addEmoji(); }} className="flex items-end gap-4"><label className="d-label">{t("Emoji")}<input value={emoji} onChange={(e) => setEmoji(e.target.value)} placeholder="🥰 🎀" className="d-line !w-40 !text-2xl" /></label><button className="d-link">{t("Add emoji")}</button></form>
      </div>
      {drafts.length > 0 && <form onSubmit={save} className="mt-6"><ul className="drafts">{drafts.map((d) => (
        <li key={d.key}><span className="shelf-art"><img src={d.url} alt="" /></span>
          <div className="grid gap-2"><label className="d-small">{t("Name")}<input value={d.name} onChange={(e) => change(d.key, { name: e.target.value })} required maxLength={PIECE.name} className="d-line" /></label>
            <label className="d-small">{t("Kind")}<select value={d.group} onChange={(e) => change(d.key, { group: e.target.value })} className="d-line">{GROUPS.map(([id, n]) => <option key={id} value={id}>{t(n)}</option>)}</select></label>
            {d.plain && <label className="choice d-small"><input type="checkbox" checked={d.bare} onChange={() => background(d)} /><span>{t("Remove the plain background")}</span></label>}
            <button type="button" className="d-link d-small" onClick={() => drop(d.key)}>{t("Don't add this one")}</button></div></li>
      ))}</ul><button className="d-btn mt-6" disabled={busy}>{t(busy ? "Saving…" : "Add to the photobooth")}</button></form>}
      {note && <p role="alert" className="mt-4 font-bold text-accent">{t(note)}</p>}
    </div>
  );
}
