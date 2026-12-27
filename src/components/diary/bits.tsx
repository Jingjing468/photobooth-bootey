"use client";
import { Check, Link2, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Entry } from "@/content/diary";
import type { Picture } from "@/lib/diary";
import { useLang } from "@/lib/i18n";

const MONTHS = "មករា កុម្ភៈ មីនា មេសា ឧសភា មិថុនា កក្កដា សីហា កញ្ញា តុលា វិច្ឆិកា ធ្នូ".split(" ");
/** Dates have no hours in the diary, so they read the same everywhere. Khmer months are written out because not every browser knows them. */
export function useDay() {
  const { lang } = useLang();
  return (v: string | number) => { const d = new Date(v); return lang === "km" ? `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}` : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }); };
}

/** The picture of one of the studio's own stories. */
export const Plate = ({ image, className = "" }: { image: Entry["image"]; className?: string }) => (
  <span className={`plate ${image.cut ? "plate-cut" : ""} ${className}`}><img src={image.src} alt="" width={image.w} height={image.h} style={{ objectPosition: image.at }} /></span>
);

/** A visitor's photo. Says so quietly if it can't be loaded. */
export function Snap({ photo, alt, className = "" }: { photo: Picture; alt: string; className?: string }) {
  const { t } = useLang();
  const [bad, setBad] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  // it may have failed before the page woke up
  useEffect(() => { const i = ref.current; if (i?.complete && !i.naturalWidth) setBad(true); }, []);
  return <span className={`snap ${className}`}>{bad ? <span className="snap-bad">{t("This photo couldn't be loaded.")}</span> : <img ref={ref} src={photo.src} alt={alt} width={photo.w} height={photo.h} loading="lazy" onError={() => setBad(true)} />}</span>;
}

/** The phone's own share sheet where there is one, otherwise the link is copied. */
export function ShareLink({ path, title, label = "Share this page" }: { path: string; title: string; label?: string }) {
  const { t } = useLang();
  const [state, setState] = useState<"" | "copied" | "manual">("");
  const url = () => new URL(path, location.origin).href;
  const copy = async () => {
    try { await navigator.clipboard.writeText(url()); setState("copied"); setTimeout(() => setState(""), 2600); } catch { setState("manual"); }
  };
  const share = async () => {
    if (!navigator.share || !matchMedia("(pointer: coarse)").matches) return copy();
    try { await navigator.share({ title, url: url() }); } catch (e) { if ((e as Error).name !== "AbortError") copy(); }
  };
  return (
    <span className="inline-flex flex-col items-start gap-2">
      <button type="button" className="d-link" onClick={share}>{state === "copied" ? <Check size={17} /> : <Share2 size={17} />}<span aria-live="polite">{t(state === "copied" ? "Link copied" : label)}</span></button>
      {state === "manual" && <label className="d-small flex items-center gap-2"><Link2 size={15} /><span className="sr-only">{t("Copy this link")}</span><input readOnly autoFocus value={url()} onFocus={(e) => e.target.select()} className="d-input !min-h-10 w-64" /></label>}
    </span>
  );
}
