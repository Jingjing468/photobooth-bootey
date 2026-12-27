"use client";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { wishes } from "@/content/event";
import { BasketBody, BasketLid, Lotus, Romduol, Shadow } from "./art";

/** The love letter's surprise. Always in English, whatever language the site is in. */
export function Surprise({ onClose }: { onClose: () => void }) {
  const [open, setOpen] = useState(false);
  const [wish, setWish] = useState(0);
  useEffect(() => setWish(Math.floor(Math.random() * wishes.length)), []);

  const unwrap = () => setOpen(true);

  return (
    <Dialog label="A basket with a blessing inside" onClose={onClose} bare>
      <div className="relative flex h-[min(620px,90svh)] w-[min(560px,92vw)] flex-col items-center justify-end overflow-hidden">
        {open && Array.from({ length: 18 }, (_, i) => (
          <motion.svg key={i} viewBox="-16 -16 32 32" className="pointer-events-none absolute bottom-40 left-1/2 w-7" aria-hidden initial={{ x: -14, y: 0, opacity: 0, scale: 0.3 }}
            animate={{ x: Math.sin(i * 2.4) * 240, y: -120 - ((i * 67) % 380), opacity: [0, 1, 1, 0.75], scale: 0.6 + (i % 3) * 0.35, rotate: i * 40 }} transition={{ duration: 1.8, delay: 0.15 + (i % 6) * 0.06, ease: "easeOut" }}>
            <Romduol s={0.36} />
          </motion.svg>
        ))}
        {open && (
          <motion.div className="paper absolute inset-x-4 top-14 z-10 rounded-sm px-7 py-8 text-center shadow-xl" initial={{ y: 260, scale: 0.4, opacity: 0, rotate: -6 }} animate={{ y: 0, scale: 1, opacity: 1, rotate: -1.2 }} transition={{ type: "spring", stiffness: 90, damping: 14, delay: 0.35 }}>
            <span className="tape -top-3 left-1/2 -translate-x-1/2" />
            <p aria-live="polite" className="mx-auto flex min-h-24 max-w-sm items-center justify-center font-hand text-[28px] font-bold leading-snug text-accent">{wishes[wish]}</p>
            <button className="btn btn-soft mt-3" onClick={() => setWish((w) => (w + 1) % wishes.length)}>Another blessing</button>
          </motion.div>
        )}
        {!open && <p className="mb-4 font-hand text-3xl font-bold text-white">Somebody left this for you.</p>}
        <motion.button onClick={unwrap} disabled={open} aria-label="Open the basket" className="relative mb-2 w-64 disabled:!cursor-default" animate={open ? { rotate: 0 } : { rotate: [0, -3, 3, -2, 0] }} transition={open ? {} : { duration: 0.8, repeat: Infinity, repeatDelay: 1.6 }}>
          <svg viewBox="-130 -190 260 200" className="overflow-visible" aria-hidden>
            <Shadow rx={124} ry={14} y={2} />
            {open && <motion.g initial={{ y: 60 }} animate={{ y: 0 }} transition={{ type: "spring", delay: 0.25 }}><g transform="translate(0 -92) scale(1.5)"><Lotus /></g></motion.g>}
            <BasketBody w={196} h={104} />
            <motion.g initial={false} animate={open ? { x: 122, y: -30, rotate: 58 } : { x: 0, y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 110, damping: 12 }}>
              <g transform="translate(0 -104)"><BasketLid w={196} /></g>
            </motion.g>
          </svg>
          {!open && <span className="btn mt-3">Open it</span>}
        </motion.button>
      </div>
    </Dialog>
  );
}
