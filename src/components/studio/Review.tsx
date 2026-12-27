"use client";
import { motion } from "framer-motion";
import { RotateCcw, Wand2 } from "lucide-react";
import { useLang } from "@/lib/i18n";
import type { Shot } from "./types";

export function Review({ shots, onRetake, onRestart, onNext }: { shots: Shot[]; onRetake: (i: number) => void; onRestart: () => void; onNext: () => void }) {
  const { t } = useLang();
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 text-center">
      <h2 className="font-swash text-3xl font-bold">{t("Here you are!")}</h2>
      <p className="mb-8 mt-1 text-lg">{t("Someone blinked? Retake just that one.")}</p>
      <ul className="flex flex-wrap items-start justify-center gap-x-4 gap-y-8">
        {shots.map((s, i) => (
          <motion.li key={s.id} className="paper relative p-3 pb-2 shadow-lg" initial={{ opacity: 0, y: 30, rotate: 0 }} animate={{ opacity: 1, y: 0, rotate: [-2, 1.5, -1, 2][i % 4] }} transition={{ delay: i * 0.12, type: "spring", stiffness: 120, damping: 14 }}>
            <span className="tape -top-3 left-1/2 -translate-x-1/2" />
            <img src={s.url} alt={t("Photo {n}", { n: i + 1 })} className="h-36 w-auto sm:h-40" style={{ aspectRatio: s.canvas.width / s.canvas.height }} />
            <button className="mt-1 inline-flex min-h-11 items-center gap-2 px-3 font-label text-sm font-bold" onClick={() => onRetake(i)} aria-label={t("Retake photo {n}", { n: i + 1 })}><RotateCcw size={15} /> {t("Retake")}</button>
          </motion.li>
        ))}
      </ul>
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <button className="btn btn-soft" onClick={onRestart}><RotateCcw size={18} /> {t("Start over")}</button>
        <button className="btn text-lg" onClick={onNext}><Wand2 size={19} /> {t("Decorate")}</button>
      </div>
    </div>
  );
}
