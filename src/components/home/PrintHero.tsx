"use client";
import { Camera, Printer, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { letter } from "@/content/event";
import { useLang } from "@/lib/i18n";
import { LetterScene } from "./LetterScene";

/** waiting, sliding out of the slot, held up to the light, turned over */
type Phase = "idle" | "print" | "lift" | "letter";
const TIMELINE: [Phase, number][] = [["print", 900], ["lift", 6000], ["letter", 7600]];

export function PrintHero() {
  const { t } = useLang();
  const [phase, setPhase] = useState<Phase>("idle");
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setPhase("lift"); return; }
    setPhase("idle");
    const timers = TIMELINE.map(([p, at]) => setTimeout(() => setPhase(p), at));
    return () => timers.forEach(clearTimeout);
  }, [run]);
  // on small screens the letter view is taller: don't let that move the page under someone reading further down
  const section = useRef<HTMLElement>(null);
  const height = useRef(0);
  useLayoutEffect(() => {
    const now = section.current!.offsetHeight, grew = height.current ? now - height.current : 0;
    height.current = now;
    if (phase === "letter" && grew > 0 && scrollY > innerHeight * .6) scrollBy({ top: grew, behavior: "instant" });
    if (phase !== "letter" && grew < 0) scrollTo({ top: 0 });
  }, [phase]);
  const up = phase === "lift" || phase === "letter";

  return (
    <section ref={section} className="printer" data-phase={phase} aria-label={t(letter.headline)}>
      <div className="printer-back">
        <p className="font-label text-[15px] font-bold text-accent">{letter.handle}</p>
        <h1 className="printer-title">{t(letter.headline)}</h1>
        <div className="slot" aria-hidden />
      </div>
      <div className="dim" aria-hidden />
      <LetterScene open={phase === "letter"} />

      <div className="print" key={run}>
        <div className="print-turn">
          <img src="/me/strip-bootey.png" alt="A printed photo strip: four photos of me in an orange beret, making a different pose in each" width={439} height={1320} />
          <article className="letter">
            <span className="letter-tape" aria-hidden /><span className="letter-tape" aria-hidden />
            <div>
              <p>{t(letter.opening)}</p>
              <h2>{t(letter.title)}</h2>
              <p>{t(letter.body)}</p>
              <p><em>{t(letter.quote)}</em></p>
              <p className="letter-sign">{t(letter.sign)}</p>
            </div>
          </article>
        </div>
      </div>

      <div className="printer-actions">
        {up && <button className="btn btn-soft" onClick={() => setPhase(phase === "letter" ? "lift" : "letter")}><RefreshCw size={18} /> {t(phase === "letter" ? "See the photo" : "Read the letter")}</button>}
        <Link href="/studio" className="btn"><Camera size={19} /> {t("Start photobooth")}</Link>
        {up && <button className="btn btn-soft !px-4" onClick={() => { setRun(run + 1); }} aria-label={t("Print it again")} title={t("Print it again")}><Printer size={19} /></button>}
      </div>
    </section>
  );
}
