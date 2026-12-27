"use client";
import { motion } from "framer-motion";
import { ArrowLeft, Camera, Check, Download, Heart, Images, LoaderCircle, Printer } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { download, exportPng, fileName, loadFonts, type Design } from "@/lib/compose";
import { savePhoto } from "@/lib/db";
import { useLang } from "@/lib/i18n";
import type { Layout } from "@/lib/layouts";
import { count } from "@/lib/visits";
import { loadStickers } from "@/lib/stickers";
import type { Shot } from "./types";

/** one print counts once, however many times it is downloaded, pinned or printed */
let counted = "";
const kept = (id: string) => { if (counted !== id) { counted = id; count("keep"); } };

type Props = { sessionId: string; startedAt: number; layout: Layout; shots: Shot[]; design: Design; onBack: () => void; onNew: () => void };

export function Finish({ sessionId, startedAt, layout, shots, design, onBack, onNew }: Props) {
  const { t } = useLang();
  const [print, setPrint] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<"no" | "saving" | "yes">("no");

  useEffect(() => {
    let live = true, url = "";
    (async () => {
      const [art] = await Promise.all([loadStickers(layout), loadFonts()]);
      const blob = await exportPng(layout, design, shots.map((s) => s.canvas), art);
      if (!live) return;
      url = URL.createObjectURL(blob);
      setPrint({ blob, url });
    })().catch(() => live && setError("The print jammed. Go back to decorating and try once more."));
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [layout, design, shots]);

  // Saving again after more decorating replaces the same print, so there are no duplicates.
  const save = async () => {
    if (!print || saved !== "no") return;
    setSaved("saving"); setError("");
    try {
      await savePhoto({ id: sessionId, blob: print.blob, w: layout.w, h: layout.h, layout: layout.id, caption: design.caption || "our little memory", createdAt: startedAt });
      setSaved("yes"); kept(sessionId);
    } catch { setSaved("no"); setError("This browser couldn't save it (it may be full, or in a private window). Please download it instead."); }
  };

  // prints only the picture, on one sheet, through a hidden page
  const onPaper = () => {
    if (!print) return;
    document.getElementById("on-paper")?.remove();
    const f = document.createElement("iframe");
    f.id = "on-paper"; f.title = t("Print"); f.style.cssText = "position:fixed;width:0;height:0;border:0;visibility:hidden";
    f.srcdoc = `<title>bootey photobooth</title><style>@page{margin:10mm}html,body{margin:0;height:100%}img{display:block;margin:auto;max-width:100%;max-height:99vh}</style><img src="${print.url}">`;
    f.onload = () => { f.contentWindow?.focus(); f.contentWindow?.print(); };
    kept(sessionId);
    document.body.append(f);
  };

  return (
    <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 pb-16 md:grid-cols-2">
      <div className="flex flex-col items-center">
        <div className="relative z-10 h-7 w-full max-w-md rounded-full bg-accent shadow-lg"><div className="absolute inset-x-6 top-2.5 h-2 rounded-full bg-[#5c121d]" /></div>
        <div className="-mt-3 flex min-h-[50svh] w-full justify-center overflow-hidden px-6 pb-10">
          {print ? <motion.img src={print.url} alt={t("Your finished print")} className="h-auto max-h-[74svh] max-w-full self-start shadow-[0_20px_34px_-14px_rgb(120_40_60/.6)]" initial={{ y: "-101%" }} animate={{ y: 0 }} transition={{ duration: 2.2, ease: [0.3, 0.1, 0.3, 1] }} />
            : <p role="status" className="flex items-center gap-2 font-hand text-2xl font-bold">{!error && <><LoaderCircle className="animate-spin" /> {t("Printing…")}</>}</p>}
        </div>
      </div>
      <div className="text-center md:text-left">
        <h2 className="font-swash text-4xl font-bold">{t("Ta-da!")}</h2>
        <p className="mt-2 max-w-sm text-lg max-md:mx-auto">{t("Take it home as a PNG, pin it to the gallery wall, or do both.")}</p>
        <div className="mt-6 flex max-w-xs flex-col gap-4 max-md:mx-auto">
          <button className="btn text-lg" disabled={!print} onClick={() => { if (print) { download(print.blob, fileName(startedAt)); kept(sessionId); } }}><Download size={20} /> {t("Download PNG")}</button>
          <button className="btn btn-soft" disabled={!print || saved !== "no"} onClick={save}>{saved === "yes" ? <><Check size={18} /> {t("Pinned to the gallery")}</> : <><Heart size={18} /> {t("Save to the gallery")}</>}</button>
          <button className="btn btn-soft" disabled={!print} onClick={onPaper}><Printer size={18} /> {t("Print")}</button>
          <button className="btn btn-soft" onClick={onBack}><ArrowLeft size={18} /> {t("Keep decorating")}</button>
          <button className="btn btn-soft" onClick={onNew}><Camera size={18} /> {t("New photos")}</button>
        </div>
        <p role="status" className="mt-4 min-h-6">{(error && t(error)) || (saved === "yes" && <Link href="/gallery" className="inline-flex min-h-11 items-center gap-2 font-bold underline underline-offset-4"><Images size={18} /> {t("See it on the wall")}</Link>)}</p>
      </div>
    </div>
  );
}
