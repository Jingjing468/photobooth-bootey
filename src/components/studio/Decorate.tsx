"use client";
import { Check, ChevronDown, Eraser, FlipHorizontal2, LoaderCircle, Pencil, Plus, RotateCcw, RotateCw, Trash2, Undo2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { drawBase, drawDoodle, drawItems, fontOf, itemBox, loadFonts, showsDate, withFilter, type Art, type Design, type FontId, type Item, type Stroke } from "@/lib/compose";
import { BACKGROUNDS, BORDERS, TEMPLATES } from "@/lib/designs";
import { FILTERS } from "@/lib/filters";
import { useLang } from "@/lib/i18n";
import type { Layout } from "@/lib/layouts";
import type { Shop } from "@/lib/shop";
import { GROUPS, loadStickers, stickerById, type StickerGroup } from "@/lib/stickers";
import { LayoutPaper } from "./LayoutPaper";
import type { Shot } from "./types";

type Section = "layout" | "order" | "templates" | "paper" | "filters" | "stickers" | "text" | "doodle";
const PENS = ["#17141A", "#FFFFFF", "#E0708F", "#E5326F", "#CDEFF7", "#FFF4A8", "#95A95E"];
const PEN_NAMES = ["Black", "White", "Rose", "Hot pink", "Soft blue", "Butter", "Green"];
const TIPS = [["Thin", 0.008], ["Medium", 0.018], ["Thick", 0.036]] as const;
const INKS = ["#421720", "#3F6FD1", "#FFFFFF", "#D85C86", "#8F2F1B", "#36592F"];
const FONTS: [FontId, string][] = [["hand", "Handwritten"], ["swash", "Storybook"], ["moul", "មូល Moul"], ["label", "Rounded"]];
const NONE: Stroke[] = [];
let serial = 0;

type Props = { shop: Shop; layout: Layout; onLayout: (id: string) => void;
  /** the photos in their places, all the photos taken, and which one goes where */
  shots: Shot[]; all: Shot[]; order: number[]; onOrder: (order: number[]) => void;
  design: Design; onChange: (fn: (d: Design) => Design) => void; onBack: () => void; onPreview: () => void };

export function Decorate({ shop, layout, onLayout, shots, all, order, onOrder, design, onChange, onBack, onPreview }: Props) {
  const { t } = useLang();
  const canvas = useRef<HTMLCanvasElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const base = useRef<HTMLCanvasElement | null>(null);
  const [art, setArt] = useState<Art | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<Section | null>("layout");
  const [group, setGroup] = useState<StickerGroup | "all">("all");
  const [moving, setMoving] = useState<number | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [pen, setPen] = useState({ color: PENS[3], tip: 1 });
  const [picked, setPicked] = useState<string | null>(null);
  const [text, setText] = useState("");
  const photos = useMemo(() => shots.map((s) => s.canvas), [shots]);
  const set = (patch: Partial<Design>) => onChange((d) => ({ ...d, ...patch }));
  const edit = (id: string, patch: Partial<Item>) => onChange((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? ({ ...i, ...patch } as Item) : i)) }));
  const current = design.items.find((i) => i.id === picked);

  useEffect(() => {
    let live = true;
    Promise.all([loadStickers(layout), loadFonts()]).then(([a]) => live && setArt(a)).catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [layout]);

  const { template, background, border, filter, caption, decor, items, date, time, doodle = NONE } = design;
  // The paper is painted once and reused while stickers move around on top.
  const paper = useMemo(() => ({ template, background, border, filter, caption, decor, date, time }), [template, background, border, filter, caption, decor, date, time]);
  useEffect(() => {
    if (!art) return;
    const b = document.createElement("canvas");
    b.width = layout.w; b.height = layout.h;
    drawBase(b.getContext("2d")!, layout, { ...paper, items: [] }, photos, art);
    base.current = b;
  }, [art, layout, paper, photos]);
  useEffect(() => {
    const c = canvas.current?.getContext("2d");
    if (!c || !base.current || !art) return;
    c.clearRect(0, 0, layout.w, layout.h);
    c.drawImage(base.current, 0, 0);
    drawItems(c, items, art);
    drawDoodle(c, doodle);
  }, [art, items, doodle, layout, paper, photos]);

  const add = (item: { kind: "sticker"; sticker: string } | { kind: "text"; text: string; font: FontId; color: string }, spot?: { x: number; y: number }) => {
    const id = `item-${Date.now()}-${++serial}`, unit = Math.min(layout.w, 1000), n = items.length;
    const s = layout.slots[n % layout.slots.length];
    const place = { id, rot: 0, x: s.x + s.w * (0.5 + ((n * 37) % 30 - 15) / 100), y: s.y + s.h * (item.kind === "text" ? 0.8 : 0.35), ...spot };
    onChange((d) => ({ ...d, items: [...d.items, item.kind === "sticker" ? { ...item, ...place, size: unit * 0.24 } : { ...item, ...place, size: unit * 0.09 }] }));
    setPicked(id);
  };
  const remove = (id: string) => { set({ items: items.filter((i) => i.id !== id) }); setPicked(null); board.current?.focus({ preventScroll: true }); };

  const toUnits = (e: PointerEvent) => { const r = board.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * layout.w, y: ((e.clientY - r.top) / r.height) * layout.h }; };
  const limit = (v: number, max: number) => Math.max(0, Math.min(max, v));
  const minMax = (v: number) => Math.max(layout.w * 0.035, Math.min(layout.w * 1.1, v));

  const drag = (e: PointerEvent<HTMLElement>, item: Item, how: "move" | "turn") => {
    if (e.button) return;
    e.preventDefault(); e.stopPropagation();
    setPicked(item.id);
    const el = e.currentTarget, from = toUnits(e), pid = e.pointerId;
    el.focus({ preventScroll: true });
    el.setPointerCapture(pid);
    const angle = (p: { x: number; y: number }) => Math.atan2(p.y - item.y, p.x - item.x), dist = (p: { x: number; y: number }) => Math.hypot(p.x - item.x, p.y - item.y);
    const move = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== pid) return;
      const p = toUnits(ev as unknown as PointerEvent);
      if (how === "move") edit(item.id, { x: limit(item.x + p.x - from.x, layout.w), y: limit(item.y + p.y - from.y, layout.h) });
      else edit(item.id, { rot: item.rot + ((angle(p) - angle(from)) * 180) / Math.PI, size: minMax((item.size * dist(p)) / Math.max(1, dist(from))) });
    };
    const end = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", end); el.removeEventListener("pointercancel", end); };
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  };
  const keys = (e: KeyboardEvent, i: Item) => {
    const step = layout.w * (e.shiftKey ? 0.05 : 0.012);
    const act: Record<string, () => void> = {
      ArrowLeft: () => edit(i.id, { x: limit(i.x - step, layout.w) }), ArrowRight: () => edit(i.id, { x: limit(i.x + step, layout.w) }),
      ArrowUp: () => edit(i.id, { y: limit(i.y - step, layout.h) }), ArrowDown: () => edit(i.id, { y: limit(i.y + step, layout.h) }),
      "+": () => edit(i.id, { size: minMax(i.size * 1.08) }), "=": () => edit(i.id, { size: minMax(i.size * 1.08) }), "-": () => edit(i.id, { size: minMax(i.size / 1.08) }),
      "[": () => edit(i.id, { rot: i.rot - 6 }), "]": () => edit(i.id, { rot: i.rot + 6 }), Delete: () => remove(i.id), Backspace: () => remove(i.id),
    };
    if (act[e.key]) { e.preventDefault(); act[e.key](); }
  };

  // pictures small enough to show in every layout at once
  const small = useMemo(() => all.map((shot) => {
    const cv = document.createElement("canvas"), src = withFilter(shot.canvas, filter);
    cv.width = 240; cv.height = Math.round((240 * src.height) / src.width);
    cv.getContext("2d")!.drawImage(src, 0, 0, cv.width, cv.height);
    return { ...shot, url: cv.toDataURL("image/jpeg", 0.8) };
  }), [all, filter]);

  const swap = (a: number, b: number) => { const next = [...order]; [next[a], next[b]] = [next[b], next[a]]; onOrder(next); setMoving(null); };
  const toggle = (id: Section, el: HTMLElement) => {
    setOpen(open === id ? null : id); setDrawing(false); setMoving(null);
    // closing the section above can push this one off the screen
    requestAnimationFrame(() => requestAnimationFrame(() => el.scrollIntoView({ block: "nearest", behavior: "smooth" })));
  };
  const section = (id: Section, title: string, body: () => ReactNode, hint?: string) => (
    <section className="border-b border-line">
      <h3><button id={`open-${id}`} aria-expanded={open === id} aria-controls={`part-${id}`} onClick={(e) => toggle(id, e.currentTarget)} className="flex min-h-14 w-full scroll-mb-40 scroll-mt-[calc(44svh+48px)] items-center gap-3 text-left font-label text-lg font-bold aria-expanded:text-accent lg:scroll-mt-4">
        <ChevronDown size={20} className={`shrink-0 transition-transform ${open === id ? "" : "-rotate-90"}`} /> {t(title)}</button></h3>
      {open === id && <div id={`part-${id}`} role="region" aria-labelledby={`open-${id}`} className="pb-6">{hint && <p className="mb-4 text-sm text-muted">{t(hint)}</p>}{body()}</div>}
    </section>
  );

  const draw = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return;
    e.preventDefault(); e.stopPropagation();
    const el = e.currentTarget, pid = e.pointerId, from = toUnits(e);
    el.setPointerCapture(pid);
    let last = from;
    onChange((d) => ({ ...d, doodle: [...(d.doodle ?? []), { color: pen.color, size: Math.min(layout.w, 1000) * TIPS[pen.tip][1], points: [from.x, from.y, from.x + 0.1, from.y] }] }));
    const move = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== pid) return;
      const p = toUnits(ev as unknown as PointerEvent);
      if (Math.hypot(p.x - last.x, p.y - last.y) < layout.w * 0.004) return;
      last = p;
      onChange((d) => { const list = d.doodle ?? [], line = list[list.length - 1]; return line ? { ...d, doodle: [...list.slice(0, -1), { ...line, points: [...line.points, p.x, p.y] }] } : d; });
    };
    const end = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", end); el.removeEventListener("pointercancel", end); };
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  };
  const drop = (e: DragEvent) => {
    const id = e.dataTransfer.getData("text/sticker");
    if (!id) return;
    e.preventDefault();
    const p = toUnits(e as unknown as PointerEvent);
    add({ kind: "sticker", sticker: id }, { x: limit(p.x, layout.w), y: limit(p.y, layout.h) });
  };

  const h3 = "mb-2 mt-5 first:mt-0 font-label text-sm font-bold text-muted";
  const wide = layout.w / layout.h;

  return (
    <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-start gap-x-10 gap-y-5 px-4 pb-16 lg:grid-cols-[minmax(0,1fr)_460px]">
      <div className="sticky top-0 z-10 flex flex-col items-center max-lg:-mx-4 max-lg:bg-blush max-lg:py-3 lg:top-4">
        <div ref={board} tabIndex={-1} role="group" aria-label={t("Your print. Select a sticker to move it.")} onPointerDown={() => setPicked(null)} onDragOver={(e) => e.dataTransfer.types.includes("text/sticker") && e.preventDefault()} onDrop={drop}
          className="relative w-[min(92vw,calc(44svh*var(--a)))] rounded-[3px] shadow-[0_22px_40px_-16px_rgb(120_40_60/.6)] outline-none lg:w-[min(100%,calc(80svh*var(--a)))]" style={{ aspectRatio: wide, ["--a" as string]: wide }}>
          <canvas ref={canvas} width={layout.w} height={layout.h} className="block h-full w-full rounded-[3px]" aria-hidden />
          {!art && <div role="status" className="paper absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">{failed ? <><p>{t("The stickers didn't load.")}</p><button className="btn" onClick={() => location.reload()}>{t("Reload")}</button></> : <LoaderCircle className="animate-spin text-accent" />}</div>}
          {art && items.map((i) => {
            const b = itemBox(i), on = i.id === picked, name = i.kind === "sticker" ? t(stickerById[i.sticker]?.name ?? "") : t("Text: {text}", { text: i.text });
            return (
              <div key={i.id} className="absolute" style={{ left: `${(i.x / layout.w) * 100}%`, top: `${(i.y / layout.h) * 100}%`, width: `${(b.w / layout.w) * 100}%`, height: `${(b.h / layout.h) * 100}%`, transform: `translate(-50%,-50%) rotate(${i.rot}deg)` }}>
                <button aria-label={t("{name}. Arrow keys move, plus and minus resize, brackets turn, Delete removes.", { name })} aria-pressed={on} onPointerDown={(e) => drag(e, i, "move")} onKeyDown={(e) => keys(e, i)} onFocus={() => setPicked(i.id)}
                  className={`absolute inset-0 !cursor-grab touch-none rounded active:!cursor-grabbing ${on ? "outline-2 outline-dashed outline-accent" : ""}`} />
                {on && <>
                  <button aria-label={t("Remove")} onPointerDown={(e) => e.stopPropagation()} onClick={() => remove(i.id)} className="absolute -left-5 -top-5 flex h-9 w-9 items-center justify-center rounded-full bg-white text-accent shadow-md"><Trash2 size={16} /></button>
                  {i.kind === "sticker" && <button aria-label={t("Flip")} title={t("Flip")} onPointerDown={(e) => e.stopPropagation()} onClick={() => edit(i.id, { flip: !i.flip })} className="absolute -right-5 -top-5 flex h-9 w-9 items-center justify-center rounded-full bg-white text-accent shadow-md"><FlipHorizontal2 size={16} /></button>}
                  <button aria-label={t("Drag to turn and resize")} onPointerDown={(e) => drag(e, i, "turn")} onKeyDown={(e) => keys(e, i)} className="absolute -bottom-5 -right-5 flex h-9 w-9 !cursor-nwse-resize touch-none items-center justify-center rounded-full bg-accent text-white shadow-md"><RotateCw size={16} /></button>
                </>}
              </div>
            );
          })}
          {drawing && <div data-draw aria-hidden onPointerDown={draw} className="absolute inset-0 touch-none cursor-crosshair rounded-[3px] outline-2 outline-offset-4 outline-dashed outline-lotus" />}
        </div>
      </div>

      <div className="paper p-4 sm:p-6">
        <h2 className="mb-2 font-label text-2xl font-bold">{t("Customize your photo")}</h2>

        {section("layout", "Change layout", () => (
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5 lg:max-h-[50svh] lg:grid-cols-4 lg:overflow-y-auto">
            {[...shop.frames, ...shop.khmer, ...shop.plain].map((l) => { const id = l.id; return (
              <button key={id} aria-pressed={layout.id === id} onClick={() => { if (id !== layout.id) { onLayout(id); setPicked(null); } }}
                className="flex flex-col items-center justify-end gap-2 rounded-2xl border-2 border-transparent px-1 pb-2 pt-3 font-label text-xs font-bold leading-tight transition-colors hover:bg-blush/60 aria-pressed:border-accent aria-pressed:bg-blush aria-pressed:text-accent">
                <LayoutPaper small layout={l} shots={l.slots.map((_, i) => small[order[i % Math.min(order.length, layout.slots.length)]])} className={`max-w-full ${l.w / l.h < 0.6 ? "h-36" : l.w > l.h ? "h-auto w-full" : "h-24"}`} />
                <span>{t(l.name)}</span>
              </button>); })}
          </div>
        ))}

        {order.length > 1 && section("order", "Reorder photos", () => <>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {order.map((photo, i) => (
              <button key={i} draggable aria-pressed={moving === i} aria-label={i < layout.slots.length ? t("Photo in place {n}", { n: i + 1 }) : t("Photo not on the print")}
                onClick={() => (moving === null ? setMoving(i) : swap(moving, i))}
                onDragStart={(e) => { e.dataTransfer.setData("text/photo", String(i)); setMoving(i); }} onDragEnd={() => setMoving(null)}
                onDragOver={(e) => e.dataTransfer.types.includes("text/photo") && e.preventDefault()}
                onDrop={(e) => { const from = e.dataTransfer.getData("text/photo"); if (from) { e.preventDefault(); swap(Number(from), i); } }}
                className={`relative rounded-xl ring-accent ring-offset-2 aria-pressed:ring-[3px] ${i < layout.slots.length ? "" : "opacity-60"}`}>
                <img src={small[photo].url} alt="" draggable={false} className="aspect-square w-full rounded-xl object-cover" />
                <span className="absolute left-1.5 top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-white px-1.5 font-label text-xs font-bold text-accent">{i < layout.slots.length ? i + 1 : t("Extra")}</span>
              </button>
            ))}
          </div>
        </>, "Tap one photo, then another, and they swap places. On a computer you can also drag them.")}

        {!layout.frame && section("templates", "Templates", () => <>
            <div className="grid grid-cols-2 gap-4 p-1 sm:grid-cols-3">
              {TEMPLATES.map((x) => <button key={x.id} aria-pressed={template === x.id} className="group text-left font-label text-sm font-bold" onClick={() => set({ template: x.id, background: x.background, border: x.border, caption: TEMPLATES.some((o) => o.title === caption) ? x.title : caption })}>
                <TemplateThumb id={x.id} layout={layout} photos={photos} art={art} filter={filter} /><span className="mt-1.5 block leading-tight group-aria-pressed:text-accent group-aria-pressed:underline group-aria-pressed:decoration-2 group-aria-pressed:underline-offset-4">{t(x.name)}</span></button>)}
            </div>
            <label className="mt-5 flex min-h-11 items-center gap-3 font-label text-sm font-bold"><input type="checkbox" className="h-5 w-5 accent-accent" checked={decor} onChange={(e) => set({ decor: e.target.checked })} /> {t("Keep the template's little decorations")}</label>
</>)}
        {!layout.frame && section("paper", "Paper", () => <>
            <h3 className={h3}>{t("Background")}</h3>
            <div className="grid grid-cols-5 gap-3 p-1">{BACKGROUNDS.map((b) => <button key={b.id} aria-label={t(b.name)} title={t(b.name)} aria-pressed={background === b.id} onClick={() => set({ background: b.id })} className="aspect-square rounded-xl border border-line ring-accent ring-offset-2 aria-pressed:ring-[3px]" style={{ background: b.css }} />)}</div>
            <h3 className={h3}>{t("Border")}</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{BORDERS.map((b) => <button key={b.id} aria-pressed={border === b.id} onClick={() => set({ border: b.id })} className="min-h-11 rounded-lg bg-white px-2 font-label text-sm font-bold ring-1 ring-line aria-pressed:bg-accent aria-pressed:text-white">{t(b.name)}</button>)}</div>
</>)}
        {section("filters", "Filters", () => <div className="grid grid-cols-3 gap-4 p-1">{FILTERS.map((f) => <button key={f.id} aria-pressed={filter === f.id} onClick={() => set({ filter: f.id })} className="group font-label text-sm font-bold"><FilterThumb photo={photos[0]} id={f.id} /><span className="mt-1.5 block group-aria-pressed:text-accent group-aria-pressed:underline group-aria-pressed:decoration-2 group-aria-pressed:underline-offset-4">{t(f.name)}</span></button>)}</div>)}

        {section("stickers", "Stickers", () => <>
          <div role="group" aria-label={t("Kinds of stickers")} className="mb-4 flex flex-wrap gap-1.5">
            {([["all", "All"], ...GROUPS.filter(([g]) => shop.stickers.some((s) => s.group === g))] as [StickerGroup | "all", string][]).map(([g, name]) => <button key={g} aria-pressed={group === g} onClick={() => setGroup(g)} className="min-h-9 rounded-full bg-blush px-3.5 font-label text-sm font-bold text-ink transition-colors hover:bg-line aria-pressed:bg-accent aria-pressed:text-white">{t(name)}</button>)}
          </div>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:max-h-[42svh] lg:overflow-y-auto">
            {shop.stickers.filter((s) => group === "all" || s.group === group).map((s) => <button key={s.id} aria-label={t("Add {name}", { name: t(s.name) })} title={t(s.name)} onClick={() => add({ kind: "sticker", sticker: s.id })} draggable onDragStart={(e) => e.dataTransfer.setData("text/sticker", s.id)}
              className="group flex aspect-square items-center justify-center rounded-2xl bg-blush/70 p-2 transition-colors hover:bg-line"><img src={s.src} alt="" loading="lazy" className="max-h-full max-w-full transition-transform group-hover:scale-110" draggable={false} /></button>)}
          </div>
        </>, "Tap a sticker to add it, or drag it onto your print. Then move it, resize it, flip it or remove it.")}

        {section("text", "Text", () => <>
            {!layout.frame && <>
            <label className={`${h3} block`} htmlFor="caption">{t("Words at the bottom")}</label>
            <input id="caption" className="field" maxLength={32} value={caption} onChange={(e) => set({ caption: e.target.value })} />
            </>}
            <form className="mt-5" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { add({ kind: "text", text: text.trim(), font: "hand", color: INKS[0] }); setText(""); } }}>
              <label className={`${h3} block`} htmlFor="words">{t("Write on the photos")}</label>
              <div className="flex gap-2"><input id="words" className="field" maxLength={40} value={text} onChange={(e) => setText(e.target.value)} /><button className="btn shrink-0" disabled={!text.trim()}><Plus size={18} /> {t("Add")}</button></div>
            </form>
            {current?.kind === "text" ? <>
              <label className={`${h3} block`} htmlFor="edit">{t("Change the selected text")}</label>
              <input id="edit" className="field" maxLength={40} value={current.text} onChange={(e) => edit(current.id, { text: e.target.value })} />
              <h3 className={h3}>{t("Lettering")}</h3>
              <div className="grid grid-cols-2 gap-2">{FONTS.map(([f, n]) => <button key={f} aria-pressed={current.font === f} onClick={() => edit(current.id, { font: f })} className="min-h-11 rounded-lg bg-white text-xl ring-1 ring-line aria-pressed:bg-accent aria-pressed:text-white" style={{ fontFamily: fontOf(f) }}>{t(n)}</button>)}</div>
              <h3 className={h3}>{t("Ink")}</h3>
              <div className="flex gap-3 p-1">{INKS.map((c, n) => <button key={c} aria-label={t(["Cocoa red", "Blue", "White", "Lotus pink", "Temple red", "Palm green"][n])} aria-pressed={current.color === c} onClick={() => edit(current.id, { color: c })} className="h-11 w-11 rounded-full border-2 border-white shadow ring-accent ring-offset-2 aria-pressed:ring-[3px]" style={{ background: c }} />)}</div>
            </> : <p className="mt-4 text-sm">{t("Add some words, then select them on the print to change the lettering and ink.")}</p>}
</>)}

        {section("doodle", "Doodle", () => <>
          <div role="group" aria-label={t("Pen colour")} className="flex flex-wrap gap-2.5 p-1">
            {PENS.map((c, n) => <button key={c} aria-label={t(PEN_NAMES[n])} title={t(PEN_NAMES[n])} aria-pressed={pen.color === c} onClick={() => setPen({ ...pen, color: c })} className="h-10 w-10 rounded-full border-[3px] border-white shadow-[0_0_0_1.5px_var(--color-line)] aria-pressed:shadow-[0_0_0_3px_var(--color-accent)]" style={{ background: c }} />)}
            <label title={t("Any colour")} className={`relative h-10 w-10 cursor-pointer rounded-full border-[3px] border-white focus-within:outline-3 focus-within:outline-accent ${PENS.includes(pen.color) ? "shadow-[0_0_0_1.5px_var(--color-line)]" : "shadow-[0_0_0_3px_var(--color-accent)]"}`} style={{ background: "conic-gradient(red,yellow,lime,cyan,blue,magenta,red)" }}>
              <input type="color" aria-label={t("Any colour")} value={pen.color} onChange={(e) => setPen({ ...pen, color: e.target.value })} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
            </label>
          </div>
          <div role="group" aria-label={t("Pen size")} className="mt-4 flex gap-2.5 p-1">
            {TIPS.map(([name], n) => <button key={name} aria-label={t(name)} title={t(name)} aria-pressed={pen.tip === n} onClick={() => setPen({ ...pen, tip: n })} className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-line aria-pressed:border-accent aria-pressed:bg-blush"><span className="rounded-full bg-ink" style={{ width: 6 + n * 7, height: 6 + n * 7 }} /></button>)}
          </div>
          <div className="mt-5 flex flex-wrap gap-2 [&>.btn]:px-4">
            <button className={`btn ${drawing ? "" : "btn-soft"}`} aria-pressed={drawing} disabled={!art} onClick={() => { setDrawing(!drawing); setPicked(null); }}><Pencil size={17} /> {t(drawing ? "Stop drawing" : "Start drawing")}</button>
            <button className="btn btn-soft" disabled={!doodle.length} onClick={() => set({ doodle: doodle.slice(0, -1) })}><Undo2 size={17} /> {t("Undo")}</button>
            <button className="btn btn-soft" disabled={!doodle.length} onClick={() => set({ doodle: [] })}><Eraser size={17} /> {t("Clear")}</button>
          </div>
        </>, "Draw right on your print. Pick a colour and a pen size, then start drawing.")}

        <div className="flex flex-wrap gap-x-8 pt-3 font-label font-bold">
          <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="h-5 w-5 accent-accent" checked={showsDate(layout, design)} onChange={(e) => set({ date: e.target.checked })} /> {t("Add date")}</label>
          <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="h-5 w-5 accent-accent" checked={!!time} onChange={(e) => set({ time: e.target.checked })} /> {t("Add time")}</label>
        </div>
        {items.length > 0 && <button className="mt-1 inline-flex min-h-11 items-center gap-2 font-label text-sm font-bold" onClick={() => { set({ items: [] }); setPicked(null); }}><Eraser size={16} /> {t("Clear stickers and text")}</button>}
        <div className="mt-4 flex gap-3 max-sm:[&>.btn]:px-4">
          <button className="btn btn-soft flex-1" onClick={onBack}><RotateCcw size={18} /> {t("Retake")}</button>
          <button className="btn flex-1 text-lg" disabled={!art} onClick={onPreview}><Check size={20} /> {t("Done")}</button>
        </div>
      </div>
    </div>
  );
}

function TemplateThumb({ id, layout, photos, art, filter }: { id: string; layout: Layout; photos: HTMLCanvasElement[]; art: Art | null; filter: Design["filter"] }) {
  const ref = useRef<HTMLCanvasElement>(null), k = 200 / layout.w;
  useEffect(() => {
    const c = ref.current?.getContext("2d"), t = TEMPLATES.find((x) => x.id === id);
    if (!c || !t || !art) return;
    c.setTransform(k, 0, 0, k, 0, 0);
    drawBase(c, layout, { template: id, background: t.background, border: t.border, filter, caption: t.title, decor: true, items: [] }, photos, art);
  }, [id, layout, photos, art, filter, k]);
  return <canvas ref={ref} width={200} height={Math.round(layout.h * k)} className="mx-auto h-36 w-auto rounded-sm shadow-md ring-accent ring-offset-2 transition-transform group-hover:-rotate-2 group-aria-pressed:ring-[3px]" aria-hidden />;
}
function FilterThumb({ photo, id }: { photo: HTMLCanvasElement; id: Design["filter"] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const small = useMemo(() => { const c = document.createElement("canvas"); c.width = 180; c.height = 150; const s = Math.max(180 / photo.width, 150 / photo.height); c.getContext("2d")!.drawImage(photo, (180 - photo.width * s) / 2, (150 - photo.height * s) / 2, photo.width * s, photo.height * s); return c; }, [photo]);
  useEffect(() => { ref.current?.getContext("2d")?.drawImage(withFilter(small, id), 0, 0); }, [small, id]);
  return <canvas ref={ref} width={180} height={150} className="w-full rounded-md border-4 border-white shadow ring-accent group-aria-pressed:ring-[3px]" aria-hidden />;
}
