"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { refit, type Design } from "@/lib/compose";
import { TEMPLATES } from "@/lib/designs";
import { useLang } from "@/lib/i18n";
import { LAYOUTS } from "@/lib/layouts";
import { count } from "@/lib/visits";
import { openShop, type Piece } from "@/lib/shop";
import { CameraBooth } from "./CameraBooth";
import { Decorate } from "./Decorate";
import { Finish } from "./Finish";
import { Review } from "./Review";
import { tinted, type Shot } from "./types";

type Step = "shoot" | "review" | "decorate" | "finish";
const STEPS: [Step, string][] = [["shoot", "Snap"], ["review", "Choose"], ["decorate", "Decorate"], ["finish", "Keep"]];
const first = TEMPLATES[0];
const freshDesign = (t = first): Design => ({ template: t.id, background: t.background, border: t.border, filter: "none", caption: t.title, decor: true, items: [] });
/** Which photo goes in which place. Extra photos wait at the end; missing ones are repeated. */
const arrange = (order: number[], places: number, photos: number) => {
  const from = order.length ? order : Array.from({ length: photos }, (_, i) => i);
  const used = Array.from({ length: places }, (_, i) => from[i % from.length]);
  return [...used, ...Array.from({ length: photos }, (_, i) => i).filter((i) => !used.includes(i))];
};
const blank = (id: string): (Shot | null)[] => LAYOUTS[id].slots.map(() => null);

export function Studio({ pieces }: { pieces: Piece[] }) {
  const shop = useMemo(() => openShop(pieces), [pieces]);
  const { t } = useLang();
  const [step, setStep] = useState<Step>("shoot");
  const [layoutId, setLayoutId] = useState("strip");
  const [shots, setShots] = useState<(Shot | null)[]>(() => blank("strip"));
  const [retake, setRetake] = useState<number | null>(null);
  const [design, setDesign] = useState(() => freshDesign());
  const [session, setSession] = useState({ id: "", at: 0 });
  /** the print can move to another layout after the photos are taken */
  const [printId, setPrintId] = useState("strip");
  const [order, setOrder] = useState<number[]>([]);
  const top = useRef<HTMLDivElement>(null);
  const layout = LAYOUTS[layoutId], print = LAYOUTS[printId];

  const pickLayout = (id: string) => { setLayoutId(id); setShots(blank(id)); };
  const restart = () => { setShots(blank(layoutId)); setRetake(null); setDesign(freshDesign()); setStep("shoot"); };
  const finishShooting = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    if (retake === null) { count("shoot"); const at = Date.now(); setPrintId(layoutId); setOrder(arrange([], layout.slots.length, layout.slots.length)); setDesign((d) => refit(d, print, layout)); setSession({ id: `print-${at}-${Math.random().toString(36).slice(2, 8)}`, at }); }
    setRetake(null);
    setStep("review");
  };
  // the home page links here with ?frame=star and so on; the photobooth templates work too
  useEffect(() => {
    const wanted = new URLSearchParams(location.search).get("frame") ?? "";
    if (Object.hasOwn(LAYOUTS, wanted) && LAYOUTS[wanted].frame) { pickLayout(wanted); return; }
    const template = TEMPLATES.find((x) => x.id === wanted);
    if (template) setDesign(freshDesign(template));
  }, []);
  const mounted = useRef(false);
  useEffect(() => { if (mounted.current) { window.scrollTo({ top: 0 }); top.current?.focus({ preventScroll: true }); } mounted.current = true; }, [step]);

  // Photos exist only in memory until they are saved, so warn before a refresh loses them.
  const unsaved = shots.some(Boolean) && step !== "finish";
  useEffect(() => {
    if (!unsaved) return;
    const f = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", f);
    return () => window.removeEventListener("beforeunload", f);
  }, [unsaved]);

  const at = STEPS.findIndex(([s]) => s === step);
  const full = useMemo(() => (shots.every(Boolean) ? (shots as Shot[]) : null), [shots]);
  const placed = useMemo(() => full && order.slice(0, print.slots.length).map((i) => full[i]), [full, order, print]);
  const changePrint = (id: string) => { setDesign((d) => refit(d, print, LAYOUTS[id])); setOrder((o) => arrange(o.slice(0, print.slots.length), LAYOUTS[id].slots.length, shots.length)); setPrintId(id); };

  return (
    <main id="main">
      <div ref={top} tabIndex={-1} className="outline-none">
        <h1 className="sr-only">{t("Photo Studio")}</h1>
        <ol className="mx-auto mb-7 mt-7 flex w-fit rounded-full bg-white/75 p-1 font-label text-sm font-bold shadow-[0_8px_30px_-14px_rgb(120_40_60/.3)]">
          {STEPS.map(([s, name], i) => <li key={s} aria-current={s === step ? "step" : undefined} className={`flex min-h-9 items-center rounded-full px-3.5 sm:px-5 ${i === at ? "bg-accent text-white" : i < at ? "text-accent" : "text-muted"}`}>{t(name)}</li>)}
        </ol>
      </div>
      {step === "shoot" && <CameraBooth shop={shop} layout={layout} shots={shots} retake={retake} filter={design.filter} onFilter={(filter) => setDesign((d) => ({ ...d, filter }))}
        onLayout={pickLayout}
        onShot={(i, s) => setShots((l) => l.map((o, k) => (k === i ? s : o)))} onDone={finishShooting} onCancelRetake={() => { setRetake(null); setStep("review"); }} />}
      {step === "review" && full && <Review shots={full.map((s) => tinted(s, design.filter))} onRetake={(i) => { setRetake(i); setStep("shoot"); }} onRestart={() => { restart(); setDesign((d) => ({ ...d, filter: design.filter })); }} onNext={() => setStep("decorate")} />}
      {step === "decorate" && full && placed && <Decorate shop={shop} layout={print} onLayout={changePrint} shots={placed} all={full} order={order} onOrder={setOrder} design={design} onChange={setDesign} onBack={() => setStep("review")} onPreview={() => setStep("finish")} />}
      {step === "finish" && placed && <Finish sessionId={session.id} startedAt={session.at} layout={print} shots={placed} design={design} onBack={() => setStep("decorate")} onNew={restart} />}
    </main>
  );
}
