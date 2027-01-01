"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, FlipHorizontal2, ImagePlus, Lightbulb, LoaderCircle, Maximize, Minimize, RefreshCw, Sparkles, Zap, ZapOff, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { POSES, poseUrl, type PoseSet } from "@/content/poses";
import { filterName, type FilterId } from "@/lib/filters";
import { useLang } from "@/lib/i18n";
import type { Layout } from "@/lib/layouts";
import type { Shop } from "@/lib/shop";
import { grab, useCamera, type CameraStatus } from "@/lib/useCamera";
import { FilteredVideo, FilterPicker } from "./FilterPicker";
import { LayoutPaper } from "./LayoutPaper";
import { PoseCard, PosePicker } from "./PoseIdeas";
import { makeShot, tinted, type Shot } from "./types";

const HELP: Partial<Record<CameraStatus, [string, string]>> = {
  idle: ["Ready when you are", "We'll ask to use your camera. Photos stay on this device."],
  denied: ["The camera is blocked", "Click the camera or lock icon by the address bar, allow the camera, then try again."],
  missing: ["No camera found", "Plug in a webcam and try again, or use photos you already have."],
  busy: ["The camera didn't start", "Another app may be using it. Close that app, then try again."],
  unsupported: ["This browser can't open the camera", "Open the site over https in Chrome, Safari or Edge, or use photos you already have."],
  lost: ["The camera was disconnected", "Check the cable, then turn it back on."],
};

/** The picture box takes the shape of the camera, within these. */
const SHAPE = [4 / 3, 16 / 9] as const;
/** 1 is everything the camera sees. Shown as 0.5×, the way phones label their widest view. */
const ZOOM = [1, 6] as const;
/** kept while the page is open, so a photo taken again matches the others */
let lastZoom = 1;
/** the poses to copy (none until somebody chooses), and how far the arrows moved them; kept for the same reason */
let lastPoses: { on: boolean; set: PoseSet; shift: number } = { on: false, set: POSES[0], shift: 0 };

type Props = {
  shop: Shop; layout: Layout; shots: (Shot | null)[];
  /** when set, only this photo is taken again */
  retake: number | null;
  filter: FilterId; onFilter: (id: FilterId) => void;
  onLayout: (id: string) => void;
  onShot: (i: number, s: Shot) => void; onDone: () => void; onCancelRetake: () => void;
};

export function CameraBooth({ shop, layout, shots, retake, filter, onFilter, onLayout, onShot, onDone, onCancelRetake }: Props) {
  const { t } = useLang();
  const cam = useCamera();
  const [mirror, setMirror] = useState(true);
  const [zoom, setZoom] = useState(lastZoom);
  const zoomRef = useRef(zoom); zoomRef.current = zoom;
  /** width over height of what the camera sends */
  const [source, setSource] = useState<number>(SHAPE[0]);
  const [poses, setPoses] = useState(lastPoses);
  const [picking, setPicking] = useState(false);
  /** while shooting: the photo to pose for, one ahead as soon as a photo is taken */
  const [poseFor, setPoseFor] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<"frames" | "khmer" | "simple" | null>(null);
  const [seconds, setSeconds] = useState(3);
  const [shooting, setShooting] = useState(false);
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState<number | null>(null);
  /** counts photos, for the little blink */
  const [blink, setBlink] = useState(0);
  const [flash, setFlash] = useState(false);
  /** the whole screen is white right now */
  const [lit, setLit] = useState(false);
  const [ring, setRing] = useState(false);
  const [preview, setPreview] = useState<Shot | null>(null);
  const [full, setFull] = useState(false);
  const [canFull, setCanFull] = useState(false);
  const [problem, setProblem] = useState("");
  const booth = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  /** each session gets a token; bumping it stops whatever is running */
  const session = useRef(0);
  const mirrorRef = useRef(mirror); mirrorRef.current = mirror;
  const flashRef = useRef(flash); flashRef.current = flash;

  const slotIndex = shooting ? index : retake ?? 0;
  const slot = layout.slots[slotIndex] ?? layout.slots[0];
  const place = slot.w / slot.h;
  /** The camera films wide whatever the frame; narrow frames get a taller picture on phones, where width is short. */
  const [phone, setPhone] = useState(false);
  const wide = Math.max(SHAPE[0], Math.min(SHAPE[1], source));
  const aspect = phone ? Math.min(wide, place) : wide;
  const filming = useRef(aspect); filming.current = aspect;
  /** the part of the picture this place in the frame will show */
  const keep = { w: Math.min(1, place / aspect), h: Math.min(1, aspect / place) };
  const showing = tab ?? (shop.khmer.some((l) => l.id === layout.id) ? "khmer" : layout.frame ? "frames" : "simple");

  useEffect(() => {
    setCanFull(!!document.fullscreenEnabled);
    const narrow = matchMedia("(max-width: 639px)"), size = () => setPhone(narrow.matches);
    size(); narrow.addEventListener("change", size);
    const f = () => setFull(document.fullscreenElement === booth.current);
    document.addEventListener("fullscreenchange", f);
    return () => { document.removeEventListener("fullscreenchange", f); narrow.removeEventListener("change", size); session.current++; };
  }, []);

  // bring the whole camera into view once it is on
  useEffect(() => { if (cam.status === "ready") booth.current?.querySelector(".paper")?.scrollIntoView({ block: "center", behavior: "smooth" }); }, [cam.status]);

  const changeZoom = useCallback((to: (z: number) => number) => setZoom((z) => Math.round(Math.max(ZOOM[0], Math.min(ZOOM[1], to(z))) * 100) / 100), []);
  useEffect(() => { lastZoom = zoom; }, [zoom]);
  useEffect(() => {
    lastPoses = poses;
    if (poses.on) for (let i = 0; i < poses.set.count; i++) new Image().src = poseUrl(poses.set, i); // no waiting between two photos
  }, [poses]);
  const { video } = cam;
  useEffect(() => { // also when a phone is turned on its side
    const v = video.current, read = () => { if (v?.videoWidth) setSource(v.videoWidth / v.videoHeight); };
    read(); v?.addEventListener("resize", read);
    return () => v?.removeEventListener("resize", read);
  }, [video, cam.status, cam.deviceId]);
  // two fingers on a phone, or a pinch on a trackpad
  useEffect(() => {
    const el = stage.current;
    if (!el || cam.status !== "ready") return;
    let apart = 0;
    const gap = (e: TouchEvent) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    const wheel = (e: WheelEvent) => { if (e.ctrlKey) { e.preventDefault(); changeZoom((z) => z * Math.exp(-e.deltaY / 100)); } };
    const down = (e: TouchEvent) => { if (e.touches.length === 2) apart = gap(e); };
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !apart) return;
      e.preventDefault();
      const now = gap(e), by = now / apart;
      if (Math.abs(by - 1) < 0.02) return; // too small to count yet
      apart = now; changeZoom((z) => z * by);
    };
    const up = () => { apart = 0; };
    el.addEventListener("wheel", wheel, { passive: false }); el.addEventListener("touchstart", down, { passive: true }); el.addEventListener("touchmove", move, { passive: false }); el.addEventListener("touchend", up);
    return () => { el.removeEventListener("wheel", wheel); el.removeEventListener("touchstart", down); el.removeEventListener("touchmove", move); el.removeEventListener("touchend", up); };
  }, [cam.status, changeZoom]);

  const halt = useCallback(() => { session.current++; setShooting(false); setCount(null); setPreview(null); setLit(false); }, []);
  useEffect(() => { if (shooting && cam.status !== "ready") { halt(); setProblem(t("The camera stopped, so we paused the session.")); } }, [cam.status, shooting, halt, t]);

  const run = async () => {
    if (shooting || cam.status !== "ready") return;
    const me = ++session.current, alive = () => me === session.current;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    setProblem(""); setShooting(true);
    const list = retake !== null ? [retake] : layout.slots.map((_, i) => i);
    for (const [k, i] of list.entries()) {
      setIndex(i); setPoseFor(i);
      for (let s = seconds; s > 0; s--) {
        setCount(s);
        await wait(1000);
        if (!alive()) return;
      }
      setCount(null);
      if (flashRef.current) { // give the camera a moment to see the light
        setLit(true);
        await wait(450);
        if (!alive()) return;
      }
      const target = layout.slots[i], cv = cam.video.current && grab(cam.video.current, filming.current, Math.max(1280, Math.max(target.w, target.h * filming.current) * layout.scale), mirrorRef.current, zoomRef.current);
      if (!cv) { halt(); setProblem(t("That photo didn't come through. Please start again.")); return; }
      setLit(false);
      setBlink((n) => n + 1);
      const shot = makeShot(cv);
      onShot(i, shot);
      setPreview(shot);
      await wait(1500);
      if (!alive()) return;
      setPreview(null);
      if (k < list.length - 1) setPoseFor(list[k + 1]);
      if (k < list.length - 1) { await wait(1500); if (!alive()) return; } // time to change pose
    }
    setShooting(false);
    onDone();
  };

  const useFiles = async (files: FileList | null) => {
    if (!files?.length || shooting) return;
    setProblem("");
    const slots = retake !== null ? [retake] : layout.slots.map((_, i) => i);
    const picked = [...files].slice(0, slots.length);
    try {
      const made = await Promise.all(picked.map(async (f, k) => {
        const s = layout.slots[slots[k]], bmp = await createImageBitmap(f), cv = grab(bmp, s.w / s.h, Math.max(1280, s.w * layout.scale), false);
        bmp.close();
        if (!cv) throw new Error("empty image");
        return makeShot(cv);
      }));
      made.forEach((s, k) => onShot(slots[k], s));
      const filled = shots.map((s, i) => s ?? (slots.indexOf(i) >= 0 ? made[slots.indexOf(i)] : null));
      if (filled.every(Boolean)) onDone();
      else setProblem(t("Added {n}. This one needs {total}, so please choose them all together.", { n: made.length, total: layout.slots.length }));
    } catch { setProblem(t("One of those files couldn't be opened as a photo. Try a JPG or PNG.")); }
    if (file.current) file.current.value = "";
  };

  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : booth.current?.requestFullscreen())?.catch(() => setProblem(t("Fullscreen isn't available here.")));
  const help = HELP[cam.status];
  const taken = shots.filter(Boolean).length;
  const live = cam.status === "ready";
  const print = useMemo(() => shots.map((s) => s && tinted(s, filter)), [shots, filter]);

  const poseAt = (shooting ? poseFor : slotIndex) + poses.shift, changing = shooting && poses.on && poseFor !== index;
  const locked = shooting || retake !== null, total = layout.slots.length;
  const pill = "min-h-10 flex-1 whitespace-nowrap rounded-full px-2 font-label text-sm font-bold text-muted transition-colors disabled:opacity-50 aria-pressed:bg-white aria-pressed:text-accent aria-pressed:shadow-sm";

  const toggle = "inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 font-label font-bold text-ink lg:max-xl:px-3 lg:max-xl:text-sm shadow-[inset_0_0_0_1.5px_var(--color-line)] transition-colors hover:bg-blush aria-pressed:bg-lotus/15 aria-pressed:text-accent aria-pressed:shadow-[inset_0_0_0_1.5px_var(--color-lotus)] max-sm:flex-1 max-sm:px-3 max-sm:text-sm";

  return (
    <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-start gap-6 px-4 pb-16 lg:grid-cols-[250px_minmax(0,1fr)_150px] xl:grid-cols-[260px_minmax(0,1fr)_180px]">
      {/* frame picker */}
      <section aria-labelledby="pick" className="paper order-2 p-4 lg:order-none">
        <h2 id="pick" className="mb-3 px-1 font-label text-lg font-bold">{t("Pick your frame")}</h2>
        <div role="group" aria-labelledby="pick" className="flex rounded-full bg-blush p-1">
          <button aria-pressed={showing === "frames"} onClick={() => setTab("frames")} className={pill}>{t("Frames")}</button>
          <button aria-pressed={showing === "khmer"} onClick={() => setTab("khmer")} className={pill}>{t("Khmer")}</button>
          <button aria-pressed={showing === "simple"} onClick={() => setTab("simple")} className={pill}>{t("Simple")}</button>
        </div>
        <div className="mt-3 grid auto-rows-min grid-cols-4 gap-1.5 p-0.5 sm:grid-cols-7 lg:max-h-[min(56svh,440px)] lg:grid-cols-2 lg:overflow-y-auto">
          {(showing === "frames" ? shop.frames : showing === "khmer" ? shop.khmer : shop.plain).map((l) => (
            <button key={l.id} disabled={locked} aria-pressed={layout.id === l.id} onClick={() => l.id !== layout.id && onLayout(l.id)}
              className="flex flex-col items-center justify-end gap-2 rounded-2xl border-2 border-transparent px-1 pb-2 pt-3 font-label text-[13px] font-bold leading-tight transition-colors hover:bg-blush/60 disabled:opacity-50 aria-pressed:border-accent aria-pressed:bg-blush aria-pressed:text-accent">
              <LayoutPaper small layout={l} className={`max-w-full ${showing === "simple" ? "h-20" : "h-32"}`} />
              <span>{t(l.name)}</span>
            </button>
          ))}
        </div>
      </section>

      {/* the booth */}
      <div ref={booth} className={`order-1 min-w-0 lg:order-none ${full ? "wallpaper flex h-full w-full flex-col items-center justify-center p-4" : ""}`}>
        {picking && <PosePicker value={poses.on ? poses.set : null} onClose={() => setPicking(false)} onPick={(set) => { setPoses((p) => (set ? { on: true, set, shift: 0 } : { ...p, on: false })); setPicking(false); }} />}
        {lit && <div aria-hidden className="screen-flash fixed inset-0 z-[100] bg-white" />}
        <div className={`relative mx-auto w-full ${full ? "max-w-[1200px]" : "max-w-[900px]"}`}>
          <div className={`paper overflow-hidden p-2.5 ${live && ring ? "ring-light" : ""}`}>
            {live && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 pb-2.5">
                <div className="flex rounded-full bg-blush p-1 font-label text-sm font-bold" role="group" aria-label={t("Countdown length")}>
                  {[3, 5, 10].map((s) => <button key={s} aria-pressed={seconds === s} disabled={shooting} onClick={() => setSeconds(s)} className="h-9 min-w-10 rounded-full px-2 text-muted aria-pressed:bg-white aria-pressed:text-accent aria-pressed:shadow-sm">{t("{n}s", { n: s })}</button>)}
                </div>
                <div className="flex min-h-11 items-center rounded-full bg-blush pr-1.5 font-label text-sm font-bold max-sm:order-first max-sm:w-full max-sm:justify-between">
                  <button aria-haspopup="dialog" disabled={shooting} onClick={() => setPicking(true)} className={`flex min-h-11 items-center gap-2 rounded-full pl-4 pr-3 hover:text-accent disabled:opacity-50 ${poses.on ? "text-accent" : ""}`}><Sparkles size={18} /> {t("Pose ideas")}</button>
                  <button role="switch" aria-checked={poses.on} aria-label={t("Show poses to copy")} title={t(poses.on ? "Turn off" : "Turn on")} disabled={shooting && !poses.on} onClick={() => (poses.on ? setPoses((p) => ({ ...p, on: false })) : setPicking(true))} className="group flex h-11 items-center gap-2 rounded-full px-1.5 disabled:opacity-50">
                    <span className="min-w-6 text-right text-[13px] text-muted group-aria-checked:text-accent">{t(poses.on ? "On" : "Off")}</span>
                    <span aria-hidden className="flex h-[26px] w-11 items-center rounded-full bg-[#cfaab6] p-[3px] transition-colors group-aria-checked:bg-accent"><span className="h-5 w-5 rounded-full bg-white shadow-sm transition-transform group-aria-checked:translate-x-[18px]" /></span>
                  </button>
                </div>
                <button role="switch" aria-checked={ring} onClick={() => setRing(!ring)} className="group flex min-h-11 items-center gap-2 rounded-full bg-blush px-4 font-label text-sm font-bold aria-checked:text-accent">
                  <Lightbulb size={18} className="group-aria-checked:fill-[#ffe08a]" /> {t("Ring light")}
                  <span aria-hidden className="h-5 w-5 rounded-full border-[3px] border-line bg-white transition-shadow group-aria-checked:border-[#ffd873] group-aria-checked:shadow-[0_0_10px_3px_#ffd873]" />
                </button>
              </div>
            )}
            <div ref={stage} className={`relative mx-auto flex touch-pan-y items-center justify-center overflow-hidden rounded-[20px] bg-blush ${live ? (full ? "aspect-(--a) w-[min(100%,(100vh-310px)*var(--a))]" : "aspect-(--a) w-[min(100%,max(320px,(100svh-250px)*var(--a)))]") : "h-[min(58svh,560px)] max-sm:h-[48svh]"}`} style={{ containerType: "size", ["--a" as string]: aspect }}>
              <div className={`relative max-h-full max-w-full overflow-hidden ${live ? "bg-[#3b1219]" : ""}`} style={{ aspectRatio: aspect, width: `min(100cqw, ${aspect * 100}cqh)`, containerType: "size" }}>
                <video ref={cam.video} playsInline muted aria-label={t("Live camera preview")} className={`h-full w-full object-cover transition-opacity ${live ? "opacity-100" : "opacity-0"}`} style={{ transform: mirror ? "scaleX(-1)" : undefined }} />
                {live && (filter !== "none" || zoom !== 1) && <FilteredVideo video={cam.video} filter={filter} mirror={mirror} aspect={aspect} zoom={zoom} />}
                {live && !preview && Math.min(keep.w, keep.h) < 0.94 && (
                  <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-sm border-2 border-dashed border-white/85 shadow-[0_0_0_100vmax_rgb(59_18_25/.22)]" style={{ width: `${keep.w * 100}%`, height: `${keep.h * 100}%` }} />
                )}
                {preview && <motion.img src={tinted(preview, filter).url} alt={t("Photo {n}, just taken", { n: index + 1 })} className="absolute inset-0 h-full w-full object-cover" initial={{ scale: 1.08 }} animate={{ scale: 1 }} />}
                <AnimatePresence>
                  {count !== null && <motion.span key={`${index}-${count}`} className="pointer-events-none absolute inset-0 flex items-center justify-center font-swash text-[min(46cqh,46cqw)] font-black text-white [text-shadow:0_4px_24px_rgb(120_40_60/.75)]" initial={{ scale: 1.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0, transition: { duration: 0.12 } }} transition={{ type: "spring", stiffness: 260, damping: 18 }}>{count}</motion.span>}
                </AnimatePresence>
                {changing && (
                  <motion.div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#3b1219]/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <p className="font-hand text-4xl font-bold text-white [text-shadow:0_2px_14px_rgb(120_40_60)]">{t("New pose!")}</p>
                    <img src={poseUrl(poses.set, poseAt)} alt={t("Pose {n}: {name}", { n: (poseAt % poses.set.count) + 1, name: t(poses.set.name) })} className="h-[62cqh] w-auto max-w-[80cqw] rounded-2xl border-4 border-white object-cover shadow-xl" />
                  </motion.div>
                )}
                {shooting && count === null && !preview && !changing && <p className="absolute inset-0 flex items-center justify-center text-center font-hand text-5xl font-bold text-white [text-shadow:0_2px_14px_rgb(120_40_60)]">{t("New pose!")}</p>}
                {preview && <p className="absolute inset-x-0 bottom-3 text-center font-hand text-3xl font-bold text-white [text-shadow:0_2px_10px_rgb(120_40_60)]">{t("Lovely!")}</p>}
              </div>
              {help && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 overflow-auto bg-blush p-5 text-center">
                  <img src="/me/bootey-sticker.webp" alt="" width={586} height={547} className="sway h-auto w-40 drop-shadow-[0_10px_12px_rgb(120_40_60/.22)] max-sm:w-24" />
                  <div role={cam.status === "idle" ? undefined : "alert"}><p className="font-label text-2xl font-bold sm:text-3xl">{t(help[0])}</p><p className="mx-auto mt-1.5 max-w-md text-balance text-muted">{t(help[1])}</p></div>
                  <div className="flex flex-wrap justify-center gap-3">
                    <button className="btn" onClick={() => cam.start()}><Camera size={18} /> {t(cam.status === "idle" ? "Turn on the camera" : "Try again")}</button>
                    <button className="btn btn-soft" onClick={() => file.current?.click()}><ImagePlus size={18} /> {t("Use my own photos")}</button>
                  </div>
                </div>
              )}
              {cam.status === "starting" && <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-blush"><LoaderCircle className="animate-spin text-accent" size={34} /><p className="font-hand text-xl font-bold">{t("Warming up the camera…")}</p></div>}
              {live && !shooting && (
                <div className="absolute right-2.5 top-2.5 flex gap-2">
                  {cam.devices.length > 1 && <button className="icon-btn !bg-white/90" onClick={cam.next} aria-label={t("Switch camera")} title={t("Switch camera")}><RefreshCw size={19} /></button>}
                  {canFull && <button className="icon-btn !bg-white/90" onClick={toggleFull} aria-label={t(full ? "Leave fullscreen" : "Fullscreen")} title={t(full ? "Leave fullscreen" : "Fullscreen")}>{full ? <Minimize size={19} /> : <Maximize size={19} />}</button>}
                </div>
              )}
              {live && !shooting && (
                <div role="group" aria-label={t("Zoom")} className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-white/90 px-1 font-label text-sm font-bold text-ink shadow-sm">
                  <button className="flex h-10 w-10 items-center justify-center rounded-full hover:text-accent disabled:opacity-40" disabled={zoom <= ZOOM[0]} onClick={() => changeZoom((z) => z - 0.2)} aria-label={t("Zoom out")} title={t("Zoom out")}><ZoomOut size={19} /></button>
                  <input type="range" min={ZOOM[0]} max={ZOOM[1]} step={0.1} value={zoom} onChange={(e) => changeZoom(() => Number(e.target.value))} aria-label={t("Zoom")} className="w-24 cursor-pointer accent-accent sm:w-36" />
                  <button className="flex h-10 w-10 items-center justify-center rounded-full hover:text-accent disabled:opacity-40" disabled={zoom >= ZOOM[1]} onClick={() => changeZoom((z) => z + 0.2)} aria-label={t("Zoom in")} title={t("Zoom in")}><ZoomIn size={19} /></button>
                  <button className="h-10 min-w-12 rounded-full pr-2 text-accent" onClick={() => changeZoom(() => 1)} aria-label={t("Show everything")} title={t("Show everything")}>{(zoom / 2).toFixed(1)}×</button>
                </div>
              )}
              {live && !preview && (
                <div className="absolute left-2.5 top-2.5 grid justify-items-start gap-2">
                  {poses.on && !changing && <PoseCard set={poses.set} at={poseAt} busy={shooting} onOpen={() => setPicking(true)} onTurn={(by) => setPoses((p) => ({ ...p, shift: (p.shift + by + p.set.count) % p.set.count }))} />}
                  {filter !== "none" && !changing && <p className="rounded-full bg-white/90 px-3 py-1 font-label text-sm font-bold text-accent">{t(filterName(filter))}</p>}
                </div>
              )}
              {blink > 0 && <motion.div key={blink} className="pointer-events-none absolute inset-0 bg-white" initial={{ opacity: 0.6 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} />}
            </div>

            {/* controls: only once there is a camera to control */}
            {live && (
              <div className="grid grid-cols-1 gap-3.5 px-0.5 pb-1.5 pt-3.5">
                <div className="flex flex-wrap items-center justify-center gap-2.5 xl:gap-4">
                  <button className={toggle} aria-pressed={mirror} onClick={() => setMirror(!mirror)}><FlipHorizontal2 size={18} /> {t(mirror ? "Mirror: On" : "Mirror: Off")}</button>
                  {shooting
                    ? <button className="btn btn-soft min-w-48 lg:max-xl:min-w-40 max-sm:order-first max-sm:w-full" onClick={halt}>{t("Stop")}</button>
                    : <button className="btn min-w-48 text-lg lg:max-xl:min-w-0 lg:max-xl:px-5 lg:max-xl:text-base max-sm:order-first max-sm:w-full" onClick={run}><Camera size={20} /> {retake !== null ? t("Retake photo {n}", { n: retake + 1 }) : total === 1 ? t("Take 1 photo") : t("Take {n} photos", { n: total })}</button>}
                  <button className={toggle} aria-pressed={flash} onClick={() => setFlash(!flash)}>{flash ? <Zap size={18} /> : <ZapOff size={18} />} {t(flash ? "Flash: On" : "Flash: Off")}</button>
                </div>
                <FilterPicker value={filter} onChange={onFilter} disabled={shooting} />
              </div>
            )}
          </div>

          <p aria-live="polite" className="mt-3 text-center empty:mt-0 lg:min-h-7 font-hand text-lg font-bold">
            {problem || (shooting ? (count !== null ? t("Photo {n} of {total}. Look at the camera!", { n: index + 1, total }) : "") : retake !== null ? t("We'll only replace this one.") : live && ring ? t("Turn your screen brightness up for more light.") : live && Math.min(keep.w, keep.h) < 0.94 ? t("Stay inside the dotted lines. That part goes on your print.") : live ? t("Squeeze in close. Everyone in the frame?") : "")}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            {cam.devices.length > 1 && !shooting && (
              <label className="flex items-center gap-2 font-label text-sm font-bold">{t("Camera")}
                <select className="field max-w-64" value={cam.deviceId} onChange={(e) => cam.start(e.target.value)}>{cam.devices.map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || t("Camera {n}", { n: i + 1 })}</option>)}</select>
              </label>
            )}
            {live && !shooting && <button className="min-h-11 font-label text-sm font-bold underline underline-offset-4" onClick={() => file.current?.click()}>{t("Use my own photos")}</button>}
            {retake !== null && !shooting && <button className="min-h-11 font-label text-sm font-bold underline underline-offset-4" onClick={onCancelRetake}>{t("Keep the old photo")}</button>}
          </div>
          <input ref={file} type="file" accept="image/*" multiple={retake === null} hidden aria-label={t("Choose photos")} onChange={(e) => useFiles(e.target.files)} />
        </div>
      </div>

      {/* paper filling up */}
      <aside aria-label={t("Your print so far")} className="hidden text-center lg:block">
        <LayoutPaper layout={layout} shots={print} current={locked ? slotIndex : undefined} className="mx-auto max-h-[58svh] w-full" />
        <p className="mt-4 font-label font-bold text-muted">{taken ? t("{n} of {total}", { n: taken, total }) : t("Your photos go here")}</p>
      </aside>
    </div>
  );
}
