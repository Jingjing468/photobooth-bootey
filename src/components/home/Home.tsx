"use client";
import { ArrowRight, Camera, Download, LayoutGrid, Sparkles } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Surprise } from "@/components/room/Surprise";
import { LayoutPaper } from "@/components/studio/LayoutPaper";
import { useLang } from "@/lib/i18n";
import { openShop, type Piece } from "@/lib/shop";
import { PrintHero } from "./PrintHero";

const STEPS = [
  [LayoutGrid, "Pick a frame", "A cute frame, a classic strip or a collage."],
  [Camera, "Strike a pose", "There's a countdown before every photo."],
  [Sparkles, "Make it yours", "Change the look, add stickers, write something."],
  [Download, "Keep it", "Download it. Your photos never leave your device."],
] as const;

export function Home({ pieces }: { pieces: Piece[] }) {
  const { t } = useLang();
  const frames = useMemo(() => openShop(pieces).home, [pieces]);
  const [basket, setBasket] = useState(false);

  return (
    <main id="main">
      <PrintHero />

      <section className="mx-auto max-w-[1120px] px-5 pb-20 pt-16" aria-labelledby="how">
        <div className="paper px-6 py-12 sm:px-10">
          <h2 id="how" className="h2 lg:text-center">{t("Four easy steps")}</h2>
          <ol className="mt-9 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([Icon, name, text]) => (
              <li key={name} className="flex gap-4 lg:flex-col lg:items-center lg:text-center">
                <span className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-blush text-accent"><Icon size={22} /></span>
                <div><h3 className="font-label text-lg font-bold">{t(name)}</h3><p className="mt-1 text-muted">{t(text)}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="frames" className="scroll-mt-8 pb-24 text-center" aria-labelledby="frames-h">
        <h2 id="frames-h" className="h2 px-5">{t("Pick your frame")}</h2>
        <p className="mx-auto mt-2 max-w-xl px-5 text-lg text-muted">{t("Choose one you love, then fill it with your own photos.")}</p>
        <ul className="mx-auto mt-8 flex max-w-[1240px] snap-x gap-6 overflow-x-auto px-6 pb-6 pt-4 min-[1240px]:justify-center min-[1240px]:gap-7 min-[1240px]:overflow-visible">
          {frames.map((l) => (
            <li key={l.id} className="shrink-0 snap-center">
              <Link href={`/studio?frame=${l.id}`} className="group block rounded-2xl">
                <LayoutPaper layout={l} className="mx-auto h-[340px] w-auto transition-transform duration-300 group-hover:-translate-y-2 group-hover:rotate-1 lg:h-[380px]" />
                <span className="mt-4 block font-label font-bold group-hover:text-accent">{t(l.name)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/studio" className="btn btn-soft mt-8">{t("Open the photobooth")} <ArrowRight size={18} /></Link>
      </section>

      <button className="letter-btn" onClick={() => setBasket(true)} aria-label={t("Open a little blessing")} title={t("A little something for you")}>
        <img src="/art/love-letter.webp" alt="" width={633} height={428} className="h-auto w-full" />
      </button>
      {basket && <Surprise onClose={() => setBasket(false)} />}
    </main>
  );
}
