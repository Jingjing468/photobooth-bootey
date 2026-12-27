"use client";
import { Ellipsis } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { applyFilter, FILTERS, filterName, paintFilter, type FilterId } from "@/lib/filters";
import { useLang } from "@/lib/i18n";
import { drawView } from "@/lib/useCamera";

const QUICK: FilterId[] = ["none", "vintage", "mono", "smooth", "eighties", "ethereal", "film", "glitch"];
const NEW: FilterId[] = ["film", "glitch"];

/** The sticker, once in every filter's colours. Painted once and kept. */
let made: Promise<Record<string, string>> | undefined;
const samples = () => (made ??= (async () => {
  const img = new Image();
  img.src = "/me/bootey-sticker.webp";
  await img.decode();
  const cv = document.createElement("canvas"), c = cv.getContext("2d")!;
  cv.width = cv.height = 168;
  const sky = c.createLinearGradient(0, 0, 168, 168);
  sky.addColorStop(0, "#ffd9b8"); sky.addColorStop(0.5, "#f3a9c0"); sky.addColorStop(1, "#9cc3e6");
  c.fillStyle = sky; c.fillRect(0, 0, 168, 168);
  c.drawImage(img, 8, 18, 152, (152 * img.height) / img.width);
  return Object.fromEntries(FILTERS.map((f) => [f.id, applyFilter(cv, f.id).toDataURL("image/jpeg", 0.85)]));
})().catch((e) => { made = undefined; throw e; }));

export function FilterPicker({ value, onChange, disabled }: { value: FilterId; onChange: (id: FilterId) => void; disabled: boolean }) {
  const { t } = useLang();
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(false);
  useEffect(() => { let on = true; samples().then((s) => on && setThumbs(s)).catch(() => {}); return () => { on = false; }; }, []);
  // a filter from the full list takes the last place, so the chosen one is always in view
  const row = QUICK.includes(value) ? QUICK : [...QUICK.slice(0, -1), value];
  const face = (id: FilterId) => (thumbs[id] ? { backgroundImage: `url(${thumbs[id]})`, backgroundSize: "cover" } : undefined);

  return (
    <>
      <div role="group" aria-label={t("Filters")} className="mx-auto flex w-fit max-w-full items-center overflow-hidden rounded-full border border-line pr-2.5">
        <div className="flex min-w-0 items-center gap-2 overflow-x-auto py-2.5 pl-3 pr-2.5 [scrollbar-width:none] sm:gap-2.5 sm:pl-4">
        {row.map((id) => (
          <button key={id} disabled={disabled} aria-pressed={value === id} aria-label={t(filterName(id))} title={t(filterName(id))} onClick={() => onChange(id)}
            className="relative h-12 w-12 shrink-0 rounded-full bg-blush transition-transform hover:scale-105 disabled:opacity-50 aria-pressed:shadow-[0_0_0_2px_#fff,0_0_0_4.5px_var(--color-accent)]" style={face(id)}>
            {NEW.includes(id) && <span aria-hidden className="absolute -right-1.5 -top-1.5 rounded-full bg-[#fff3b0] px-1.5 font-label text-[10px] font-bold leading-4 text-accent shadow-sm">{t("new")}</span>}
          </button>
        ))}
        </div>
        <button disabled={disabled} aria-label={t("All filters")} title={t("All filters")} aria-haspopup="dialog" onClick={() => setOpen(true)}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-transform hover:scale-105 disabled:opacity-50"><Ellipsis size={24} /></button>
      </div>
      {open && (
        <Dialog label={t("Choose a filter")} onClose={() => setOpen(false)} className="w-[520px] p-5 sm:p-8">
          <h2 className="mb-6 mt-1 px-10 text-center font-label text-2xl font-bold text-accent">{t("Choose a filter")}</h2>
          <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-5">
            {FILTERS.map((f) => (
              <button key={f.id} aria-pressed={value === f.id} onClick={() => { onChange(f.id); setOpen(false); }} className="group rounded-2xl font-label text-sm font-bold aria-pressed:text-accent">
                <span className="mx-auto block aspect-square w-full max-w-24 rounded-[22px] bg-blush transition-transform group-hover:scale-105 group-aria-pressed:shadow-[0_0_0_3px_#fff,0_0_0_6px_var(--color-accent)]" style={face(f.id)} />
                <span className="mt-2.5 block leading-tight">{t(f.name)}</span>
              </button>
            ))}
          </div>
        </Dialog>
      )}
    </>
  );
}

/** Draws the camera, zoomed and in the chosen colours, over the plain video. */
export function FilteredVideo({ video, filter, mirror, aspect, zoom }: { video: RefObject<HTMLVideoElement | null>; filter: FilterId; mirror: boolean; aspect: number; zoom: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const zoomed = useRef(zoom); zoomed.current = zoom; // read on every frame, so sliding stays smooth
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    // recolouring is slow, so that picture stays small enough to keep moving smoothly on phones
    const side = filter === "none" ? 1280 : 640;
    cv.width = Math.round(aspect >= 1 ? side : side * aspect); cv.height = Math.round(cv.width / aspect);
    let raf = 0, rest = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const v = video.current;
      if (!v || v.readyState < 2 || !v.videoWidth || now < rest) return;
      const began = performance.now();
      drawView(cv, v, mirror, zoomed.current);
      paintFilter(cv, filter);
      // slower devices get fewer frames instead of a stuck page
      rest = now + Math.max(30, (performance.now() - began) * 2);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [video, filter, mirror, aspect]);
  return <canvas ref={ref} aria-hidden className="absolute inset-0 h-full w-full" />;
}
